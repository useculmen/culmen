import "@culmen/css/voice-session.css";
import { createWebRtcVoice } from "@culmen/core/adapters/webrtc-voice";
import { createOperator, defineAction } from "@culmen/core/engines/bridge";
import { createPointing, operateByVoice } from "@culmen/core/engines/voice-operator";
import type { VoiceEvent, VoiceSessionStatus } from "@culmen/core/engines/voice-session";
import { describeVoiceSession } from "@culmen/conformance/voice-session";
import { createVoiceFixture } from "@culmen/conformance/voice-session-fixtures";
import { Activity, StrictMode, type ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { server, userEvent } from "vitest/browser";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import type { VoiceSessionProps } from "./types.ts";
import { VoiceSession } from "./voice-session.tsx";

describeVoiceSession(({ class: className, ...props }, container) => {
  const fixture = createVoiceFixture();
  return mount(
    <StrictMode>
      <VoiceSession {...fixture.props} {...props} className={className} />
    </StrictMode>,
    container,
  );
});

let dispose = () => {};

afterEach(() => {
  dispose();
  vi.restoreAllMocks();
});

const root = () => document.querySelector<HTMLElement>(".culmen-voice-session")!;

const status = () => root().dataset["status"];

const pressToggle = () =>
  userEvent.click(root().querySelector<HTMLElement>(".culmen-voice-session__toggle")!);

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const mounted = mountWith(first, view, document.body);
  dispose = mounted.dispose;
  return mounted;
};

const listen = () => {
  const fixture = createVoiceFixture();
  const open = vi
    .spyOn(navigator.mediaDevices, "getUserMedia")
    .mockImplementation(fixture.openMicrophone);
  return { ...fixture, open };
};

const isLive = (stream: MediaStream) =>
  stream.getTracks().some(({ readyState }) => readyState === "live");

const answer = "Three invoices are open. The oldest one is from March, and the others are new.";

test("ends the conversation when it is removed", async () => {
  const { props, open, microphones, closed, send } = listen();
  const onStatusChange = vi.fn();
  const { dispose: remove } = show(null, () => (
    <StrictMode>
      <VoiceSession {...props} onStatusChange={onStatusChange} />
    </StrictMode>
  ));
  await pressToggle();
  await expect.poll(status).toBe("running");
  send({ type: "agent-text", id: "a", delta: "Three invoices are open." });
  send({ type: "agent-started", id: "a" });
  const updated = vi.fn();
  props.log.subscribe(updated);
  remove();
  dispose = () => {};
  await expect.poll(closed).toBe(1);
  expect(updated).toHaveBeenCalled();
  expect(open).toHaveBeenCalledOnce();
  expect(microphones.map(isLive)).toEqual([false]);
  expect(onStatusChange.mock.calls.flat()).toEqual(["preparing", "running"]);
});

test("ends when React hides it, and can start again after it shows", async () => {
  const { props, microphones, closed } = listen();
  const onStatusChange = vi.fn();
  const { set } = show<"visible" | "hidden">("visible", (mode) => (
    <Activity mode={mode}>
      <VoiceSession {...props} onStatusChange={onStatusChange} />
    </Activity>
  ));
  await pressToggle();
  await expect.poll(status).toBe("running");
  set("hidden");
  await expect.poll(closed).toBe(1);
  expect(microphones.map(isLive)).toEqual([false]);
  set("visible");
  await expect.poll(status).toBe("idle");
  expect(onStatusChange).toHaveBeenLastCalledWith("idle");
  await pressToggle();
  await expect.poll(status).toBe("running");
  expect(microphones.map(isLive)).toEqual([false, true]);
});

test("tells the newest handlers, and keeps the app's own props", async () => {
  const { props } = listen();
  const [first, second] = [vi.fn(), vi.fn()];
  const ref = vi.fn(() => () => {});
  const onKeyDown = vi.fn();
  const { set } = show<VoiceSessionProps["onStatusChange"]>(first, (onStatusChange) => (
    <VoiceSession {...props} {...{ ref, onKeyDown, onStatusChange }} data-testid="call" />
  ));
  set(second);
  await pressToggle();
  await expect.poll(status).toBe("running");
  await userEvent.keyboard("{Shift}");
  expect(first).not.toHaveBeenCalled();
  expect(second.mock.calls.flat()).toEqual<VoiceSessionStatus[]>(["preparing", "running"]);
  expect(ref).toHaveBeenCalledExactlyOnceWith(document.querySelector("[data-testid=call]"));
  expect(onKeyDown).toHaveBeenCalled();
});

test("draws the captions for each word, and the bar for none", async () => {
  const { props, send } = listen();
  show(null, () => <VoiceSession {...props} agent="Ada" />);
  await pressToggle();
  await expect.poll(status).toBe("running");
  send({ type: "agent-text", id: "a", delta: answer });
  send({ type: "agent-started", id: "a" });
  const caption = () => root().querySelector(".culmen-captions__text")?.textContent ?? "";
  await expect.poll(caption).not.toBe("");
  const level = vi.spyOn(root().style, "setProperty");
  const before = caption().length;
  const drawn = await componentsDrawn(() =>
    expect.poll(() => caption().length, { timeout: 5000 }).toBeGreaterThan(before + 10),
  );
  const captions = drawn.filter((name) => name === "Captions").length;
  expect(captions).toBeGreaterThan(0);
  expect(level.mock.calls.length).toBeGreaterThan(captions);
  expect(drawn).not.toContain("VoiceSession");
  expect(drawn).not.toContain("Button");
});

test.skipIf(server.browser === "webkit")(
  "talks over WebRTC, tells the service what was heard and notices when it leaves",
  async () => {
    const fixture = listen();
    const service = new RTCPeerConnection();
    const received: unknown[] = [];
    const channel = Promise.withResolvers<RTCDataChannel>();
    service.addEventListener("datachannel", (event) => {
      event.channel.addEventListener("message", ({ data }) =>
        received.push(JSON.parse(String(data))),
      );
      channel.resolve(event.channel);
    });
    const answerTo = async (offer: string) => {
      await service.setRemoteDescription({ type: "offer", sdp: offer });
      const voice = await fixture.openMicrophone();
      for (const track of voice.getTracks()) service.addTrack(track, voice);
      await service.setLocalDescription();
      await expect.poll(() => service.localDescription!.sdp).toContain("a=candidate");
      return service.localDescription!.sdp;
    };
    const operator = createOperator();
    const countRows = defineAction({ summary: "Count", inputs: {}, effect: "read" }, () => 3);
    operator.offer({ countRows });
    const transport = operateByVoice(
      createWebRtcVoice({
        exchange: answerTo,
        read: (message) => [message as VoiceEvent],
        cut: ({ id, playedFor }) => [{ type: "cut", id, playedFor }],
        offer: (tools) => [{ type: "tools", names: tools.map(({ name }) => name) }],
        answer: (id, result) => [{ type: "result", id, result }],
      }),
      { operator, agent: { id: "voice" }, pointing: createPointing({ thingAt: () => undefined }) },
    );
    show(null, () => <VoiceSession {...fixture.props} transport={transport} />);
    await pressToggle();
    await expect.poll(status, { timeout: 5000 }).toBe("running");
    expect(service.getReceivers().map(({ track }) => track.kind)).toEqual(["audio"]);
    const events = await channel.promise;
    await expect
      .poll(() => received)
      .toEqual([{ type: "tools", names: ["readPointing", "countRows"] }]);
    operator.offer({ countMore: countRows });
    await expect
      .poll(() => received[1])
      .toEqual({ type: "tools", names: ["readPointing", "countRows", "countMore"] });
    events.send(JSON.stringify({ type: "tool-call", id: "c", tool: "countRows", input: {} }));
    await expect
      .poll(() => received[2])
      .toEqual({ type: "result", id: "c", result: { ok: true, result: 3 } });
    events.send(JSON.stringify({ type: "agent-text", id: "a", delta: "Three invoices are open." }));
    events.send(JSON.stringify({ type: "agent-started", id: "a" }));
    await expect
      .poll(() => root().querySelector(".culmen-captions__text")?.textContent, { timeout: 5000 })
      .toMatch(/^Three/);
    await userEvent.keyboard("{Escape}");
    await expect
      .poll(() => received[3])
      .toMatchObject({
        type: "cut",
        id: "a",
        playedFor: expect.any(Number),
      });
    operator.destroy();
    service.close();
    await expect.poll(status, { timeout: 5000 }).toBe("failed");
  },
);

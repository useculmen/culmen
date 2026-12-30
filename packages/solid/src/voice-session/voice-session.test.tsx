import "@culmen/css/voice-session.css";
import { createWebRtcVoice } from "@culmen/core/adapters/webrtc-voice";
import { createOperator, defineAction } from "@culmen/core/engines/bridge";
import { createPointing, operateByVoice } from "@culmen/core/engines/voice-operator";
import { playSound, type VoiceEvent } from "@culmen/core/engines/voice-session";
import { describeVoiceSession } from "@culmen/conformance/voice-session";
import { createVoiceFixture } from "@culmen/conformance/voice-session-fixtures";
import { render } from "@solidjs/web";
import { createSignal, flush, untrack } from "solid-js";
import { expect, test, vi } from "vitest";
import { server, userEvent } from "vitest/browser";
import { VoiceSession } from "./voice-session.tsx";

describeVoiceSession((props, container) => {
  const fixture = createVoiceFixture();
  const dispose = render(() => <VoiceSession {...fixture.props} {...props} />, container);
  flush();
  return dispose;
});

test("ends the conversation when it is removed", async () => {
  const { props, openMicrophone, microphones, closed, send } = createVoiceFixture();
  vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(openMicrophone);
  const dispose = render(() => <VoiceSession {...props} />, document.body);
  flush();
  const root = document.querySelector<HTMLElement>(".culmen-voice-session")!;
  await userEvent.click(root.querySelector("button")!);
  await expect.poll(() => root.dataset.status).toBe("running");
  send({ type: "agent-text", id: "a", delta: "Three invoices are open." });
  send({ type: "agent-started", id: "a" });
  const [updates, setUpdates] = createSignal(0);
  props.log.subscribe(() => setUpdates((count) => count + 1));
  dispose();
  await expect.poll(closed).toBe(1);
  flush();
  expect(untrack(updates)).toBeGreaterThan(0);
  expect(microphones[0]!.getTracks()[0]!.readyState).toBe("ended");
  vi.restoreAllMocks();
});

test("closes the sound once when the person stops while it starts", async () => {
  const close = vi.spyOn(AudioContext.prototype, "close").mockResolvedValue();
  const controller = new AbortController();
  const starting = playSound(
    await createVoiceFixture().openMicrophone(),
    () => undefined,
    controller.signal,
  );
  controller.abort();
  await expect(starting).rejects.toThrow();
  expect(close).toHaveBeenCalledOnce();
  vi.restoreAllMocks();
});

test.skipIf(server.browser === "webkit")(
  "talks over WebRTC, tells the service what was heard and notices when it leaves",
  async () => {
    const fixture = createVoiceFixture();
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(fixture.openMicrophone);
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
    const dispose = render(
      () => <VoiceSession {...fixture.props} transport={transport} />,
      document.body,
    );
    flush();
    const root = document.querySelector<HTMLElement>(".culmen-voice-session")!;
    await userEvent.click(root.querySelector("button")!);
    await expect.poll(() => root.dataset.status, { timeout: 5000 }).toBe("running");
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
      .poll(() => root.querySelector(".culmen-captions__text")?.textContent, { timeout: 5000 })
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
    await expect.poll(() => root.dataset.status, { timeout: 5000 }).toBe("failed");
    dispose();
    vi.restoreAllMocks();
  },
);

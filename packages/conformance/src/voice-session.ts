import type { SpecProps } from "@culmen/core";
import type { RunLog } from "@culmen/core/engines/runs";
import type { VoiceSessionStatus, VoiceTransport } from "@culmen/core/engines/voice-session";
import spec from "@culmen/core/specs/voice-session";
import { expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic } from "./static.ts";
import { createVoiceFixture } from "./voice-session-fixtures.ts";

export interface VoiceSessionContract extends SpecProps<typeof spec> {
  class?: string;
  transport?: VoiceTransport | (() => Promise<VoiceTransport>);
  log?: RunLog;
  runId?: string;
  agent?: string;
  microphone?: string;
  onStatusChange?: (status: VoiceSessionStatus) => void;
}

export type Render = (props: VoiceSessionContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-voice-session__${name}`)!;

const control = (root: Element, label: string) =>
  root.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;

const captions = (root: Element) =>
  [...root.querySelectorAll(".culmen-captions__text")].map((line) => line.textContent);

const isLive = (stream: MediaStream) =>
  stream.getTracks().some((track) => track.readyState === "live");

const answer = "Three invoices are open. The oldest one is from March, and the others are new.";

export function describeVoiceSession(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, VoiceSessionContract>(spec, render);

  test("VoiceSession meets the 24 by 24 CSS pixel target size", () => {
    const { width, height } = part(mount(), "toggle").getBoundingClientRect();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  });

  const talk = async (props: Partial<VoiceSessionContract> = {}) => {
    const fixture = createVoiceFixture();
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(fixture.openMicrophone);
    const root = mount({ ...fixture.props, ...props });
    await userEvent.click(part(root, "toggle"));
    await expect.poll(() => root.dataset.status).toBe("running");
    return { root, ...fixture };
  };

  const listen = async (props?: Partial<VoiceSessionContract>) => {
    const session = await talk(props);
    session.send({ type: "agent-text", id: "a1", delta: answer });
    session.send({ type: "agent-started", id: "a1" });
    await expect.poll(() => captions(session.root)[0]?.length ?? 0).toBeGreaterThan(5);
    return session;
  };

  describe.runIf(scripted)("VoiceSession behavior", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    test("connects, passes axe while it runs, and lets go of everything at the end", async () => {
      const onStatusChange = vi.fn();
      const { root, microphones, closed } = await talk({ onStatusChange });
      const toggle = part(root, "toggle");
      expect(part(root, "status").textContent).toBe("Connected. You can speak now");
      expect(toggle.textContent).toBe("End");
      expect(document.activeElement).toBe(toggle);
      await expectNoAxeViolations();
      const closeSound = vi.spyOn(AudioContext.prototype, "close");
      await userEvent.click(toggle);
      expect(closeSound).toHaveBeenCalledOnce();
      expect(root.dataset.status).toBe("done");
      expect(closed()).toBe(1);
      expect(microphones.map(isLive)).toEqual([false]);
      expect(onStatusChange.mock.calls.flat()).toEqual(["preparing", "running", "done"]);
    });

    test("shows both sides as they are heard and follows the voice", async () => {
      const { root, send, props } = await talk({ agent: "Ada" });
      send({ type: "person-started", id: "p1" });
      await expect.poll(() => part(root, "speaker").textContent).toBe("You are speaking");
      send({ type: "person-stopped", id: "p1" });
      send({ type: "person-text", id: "p1", text: "Which invoices are open?", done: true });
      send({ type: "agent-text", id: "a1", delta: answer });
      send({ type: "agent-started", id: "a1" });
      await expect.poll(() => captions(root).length).toBe(2);
      const [asked, heard] = captions(root);
      expect(asked).toBe("Which invoices are open?");
      expect(answer.startsWith(heard!)).toBe(true);
      expect(heard).not.toBe(answer);
      expect(part(root, "speaker").textContent).toBe("Ada is speaking");
      expect(Number(root.style.getPropertyValue("--culmen-voice-session-level"))).toBeGreaterThan(
        0.1,
      );
      expect(props.log.state().runs.get("run")!.messages).toHaveLength(2);
    });

    test.each(["Escape", "the button"])("cuts the agent off with %s", async (way) => {
      const { root, cuts, props } = await listen();
      const mute = vi.spyOn(HTMLMediaElement.prototype, "muted", "set");
      if (way === "Escape") await userEvent.keyboard("{Escape}");
      else await userEvent.click(control(root, "Stop speaking"));
      expect(cuts).toHaveLength(1);
      expect(mute).toHaveBeenLastCalledWith(true);
      expect(root.dataset.status).toBe("running");
      expect(control(root, "Stop speaking").getAttribute("aria-disabled")).toBe("true");
      expect(props.log.state().runs.get("run")!.messages[0]!.parts).toMatchObject([
        { text: cuts[0]!.text, streaming: false },
      ]);
    });

    test("turns the microphone and the captions off and on", async () => {
      const { root, microphones } = await listen();
      const isOn = () => microphones[0]!.getAudioTracks()[0]!.enabled;
      const mute = control(root, "Mute microphone");
      await userEvent.click(mute);
      expect([isOn(), mute.getAttribute("aria-pressed")]).toEqual([false, "true"]);
      await userEvent.click(mute);
      expect([isOn(), mute.getAttribute("aria-pressed")]).toEqual([true, "false"]);
      await userEvent.click(control(root, "Captions"));
      expect(captions(root)).toEqual([]);
      expect(control(root, "Captions").getAttribute("aria-pressed")).toBe("false");
    });

    test("shows only what was spoken in this conversation", async () => {
      const { root, props } = await listen();
      props.log.report({
        id: "typed",
        runId: "run",
        type: "message",
        change: {
          type: "message",
          message: {
            id: "typed",
            from: "user",
            parts: [{ type: "text", id: "typed", text: "Typed", streaming: false }],
          },
        },
      });
      await expect.poll(() => captions(root)[0]!.length).toBeGreaterThan(20);
      expect(captions(root)).toHaveLength(1);
    });

    test("loads a transport on the first press only", async () => {
      const fixture = createVoiceFixture();
      const load = vi.fn(async () => fixture.props.transport);
      mount({ ...fixture.props, transport: load });
      expect(load).not.toHaveBeenCalled();
      const { root } = await talk({ transport: load });
      expect(load).toHaveBeenCalledOnce();
      expect(root.dataset.status).toBe("running");
    });

    test("asks for the default microphone, or for the chosen one without insisting on it", async () => {
      const wanted = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      await talk();
      const ask = vi.mocked(navigator.mediaDevices.getUserMedia);
      expect(ask.mock.calls).toEqual([[{ audio: wanted }]]);
      ask.mockClear();
      await talk({ microphone: "headset" });
      expect(ask.mock.calls).toEqual([[{ audio: { ...wanted, deviceId: { ideal: "headset" } } }]]);
    });

    test("starts once for a double click, and a second press stops the wait", async () => {
      const opened = Promise.withResolvers<MediaStream>();
      const ask = vi.spyOn(navigator.mediaDevices, "getUserMedia").mockReturnValue(opened.promise);
      const root = mount();
      const toggle = part(root, "toggle");
      await userEvent.dblClick(toggle);
      await expect.poll(() => ask.mock.calls.length).toBe(1);
      expect(toggle.textContent).toBe("Cancel");
      await userEvent.click(toggle);
      expect(root.dataset.status).toBe("idle");
      const stream = await createVoiceFixture().openMicrophone();
      opened.resolve(stream);
      await expect.poll(() => isLive(stream)).toBe(false);
      expect(root.dataset.status).toBe("idle");
    });

    test("says why it failed and can start again", async () => {
      const microphone = vi
        .spyOn(navigator.mediaDevices, "getUserMedia")
        .mockRejectedValue(new DOMException("", "NotAllowedError"));
      const fixture = createVoiceFixture();
      const root = mount(fixture.props);
      await userEvent.click(part(root, "toggle"));
      await expect
        .poll(() => part(root, "status").textContent)
        .toBe("Allow the microphone in your browser, then try again");
      microphone.mockImplementation(fixture.openMicrophone);
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => root.dataset.status).toBe("running");
      control(root, "Captions").focus();
      fixture.send({ type: "closed", error: new Error("Lost") });
      await expect
        .poll(() => part(root, "status").textContent)
        .toBe("The conversation was cut off. Try again");
      expect(document.activeElement).toBe(part(root, "toggle"));
    });
  });
}

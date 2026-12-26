import type { SpecProps } from "@culmen/core";
import spec from "@culmen/core/specs/voice-input";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic } from "./static.ts";

export interface VoiceInputContract extends SpecProps<typeof spec> {
  class?: string;
  maxDuration?: number;
  microphone?: string;
  onRecord?: (sound: Blob, duration: number) => void | Promise<void>;
  onListen?: (sound: AsyncIterable<Blob>, signal: AbortSignal) => Promise<void>;
}

export type Render = (props: VoiceInputContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-voice-input__${name}`)!;

const words = (root: Element) => part(root, "status").textContent;

export const canRecord = typeof MediaRecorder !== "undefined";

const createMicrophone = () => {
  const context = new AudioContext();
  const tone = context.createOscillator();
  const output = context.createMediaStreamDestination();
  tone.connect(output);
  tone.start();
  void context.resume();
  return output.stream;
};

const giveMicrophone = (stream: () => Promise<MediaStream>) =>
  vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(stream);

const isRecording = (stream: MediaStream) =>
  stream.getTracks().some((track) => track.readyState === "live");

export const pressToSpeak = async (root: HTMLElement) => {
  let stream!: MediaStream;
  giveMicrophone(async () => (stream = createMicrophone()));
  await userEvent.click(part(root, "toggle"));
  return () => stream;
};

export const startListening = async (root: HTMLElement) => {
  const stream = await pressToSpeak(root);
  await expect.poll(() => root.dataset.status).toBe("running");
  return { root, stream: stream() };
};

export function describeVoiceInput(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, VoiceInputContract>(spec, render);

  const listen = (props?: VoiceInputContract) => startListening(mount(props));

  describe("VoiceInput parts", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = part(mount(), "toggle").getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted && canRecord)("VoiceInput behavior", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    test("records, then hands over the sound and waits for the text", async () => {
      const { promise, resolve: written } = Promise.withResolvers<void>();
      const onRecord = vi.fn(() => promise);
      const { root, stream } = await listen({ onRecord });
      const toggle = part(root, "toggle");
      expect(words(root)).toBe("Listening");
      expect(toggle.getAttribute("aria-label")).toBe("Stop and use it");
      await expect
        .poll(() => Number(root.style.getPropertyValue("--culmen-voice-input-level")))
        .toBeGreaterThan(0.1);
      await userEvent.click(toggle);
      await expect.poll(() => onRecord.mock.calls.length).toBe(1);
      const [sound, duration] = onRecord.mock.calls[0] as unknown as [Blob, number];
      expect(sound.size).toBeGreaterThan(0);
      expect(duration).toBeGreaterThan(0);
      expect(isRecording(stream)).toBe(false);
      expect(words(root)).toBe("Writing it down");
      await userEvent.click(toggle, { force: true });
      expect(root.dataset.status).toBe("writing");
      written();
      await expect.poll(() => root.dataset.status).toBe("idle");
      expect(document.activeElement).toBe(toggle);
    });

    test.each(["Escape", "the button"])("drops the sound with %s", async (way) => {
      const onRecord = vi.fn();
      const { root, stream } = await listen({ onRecord });
      if (way === "Escape") await userEvent.keyboard("{Escape}");
      else await userEvent.click(part(root, "discard"));
      await expect.poll(() => root.dataset.status).toBe("idle");
      expect(isRecording(stream)).toBe(false);
      expect(onRecord).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(part(root, "toggle"));
    });

    test("asks for the default microphone, or for the chosen one without insisting on it", async () => {
      const ask = giveMicrophone(async () => createMicrophone());
      const roots = [mount(), mount({ microphone: "" }), mount({ microphone: "headset" })];
      expect(ask).not.toHaveBeenCalled();
      for (const root of roots) {
        await userEvent.click(part(root, "toggle"));
        await expect.poll(() => root.dataset.status).toBe("running");
      }
      expect(ask.mock.calls).toEqual([
        [{ audio: true }],
        [{ audio: true }],
        [{ audio: { deviceId: { ideal: "headset" } } }],
      ]);
    });

    test("starts once for a double click and for Enter held down", async () => {
      const onRecord = vi.fn();
      const ask = giveMicrophone(() => Promise.resolve(createMicrophone()));
      const root = mount({ onRecord });
      const toggle = part(root, "toggle");
      await userEvent.dblClick(toggle);
      await expect.poll(() => root.dataset.status).toBe("running");
      await userEvent.keyboard("{Escape}");
      await userEvent.keyboard("{Enter>8/}");
      await expect.poll(() => root.dataset.status).toBe("running");
      expect(ask).toHaveBeenCalledTimes(2);
      expect(onRecord).not.toHaveBeenCalled();
    });

    test("keeps what was said when the microphone is unplugged", async () => {
      const onRecord = vi.fn();
      const { stream } = await listen({ onRecord });
      const [track] = stream.getTracks();
      track!.stop();
      await expect.poll(() => onRecord.mock.calls.length).toBe(1);
    });

    test("stops by itself at the longest time", async () => {
      const onRecord = vi.fn();
      await listen({ onRecord, maxDuration: 0.3 });
      await expect.poll(() => onRecord.mock.calls.length).toBe(1);
    });

    test("keeps focus when it stops by itself under the button that drops the sound", async () => {
      const { root } = await listen({ onRecord: vi.fn(), maxDuration: 0.3 });
      part(root, "discard").focus();
      await expect.poll(() => root.dataset.status).toBe("idle");
      expect(document.activeElement).toBe(part(root, "toggle"));
    });

    test("reports no error when it ends before the sound can be measured", async () => {
      const unhandled = vi.fn((event: PromiseRejectionEvent) => event.preventDefault());
      window.addEventListener("unhandledrejection", unhandled);
      const root = mount();
      const { resume } = AudioContext.prototype;
      AudioContext.prototype.resume = () =>
        Promise.reject(new DOMException("Closed before resume completed", "InvalidStateError"));
      giveMicrophone(async () => new AudioContext().createMediaStreamDestination().stream);
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => root.dataset.status).toBe("running");
      await userEvent.keyboard("{Escape}");
      await new Promise((resolve) => setTimeout(resolve));
      window.removeEventListener("unhandledrejection", unhandled);
      AudioContext.prototype.resume = resume;
      expect(unhandled).not.toHaveBeenCalled();
    });

    test("lets go of a microphone that comes after the person stopped waiting", async () => {
      const stream = createMicrophone();
      const { promise, resolve: allow } = Promise.withResolvers<MediaStream>();
      giveMicrophone(() => promise);
      const root = mount();
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => words(root)).toBe("Waiting for the microphone");
      await expect
        .poll(() => vi.mocked(navigator.mediaDevices.getUserMedia).mock.calls.length)
        .toBe(1);
      await userEvent.click(part(root, "toggle"));
      expect(root.dataset.status).toBe("idle");
      allow(stream);
      await expect.poll(() => isRecording(stream)).toBe(false);
      expect(root.dataset.status).toBe("idle");
    });

    test.each([
      ["NotAllowedError", "Allow the microphone in your browser, then try again"],
      ["NotFoundError", "No microphone found"],
      ["AbortError", "That did not work. Try again"],
    ])("explains %s and can start again", async (name, text) => {
      giveMicrophone(() => Promise.reject(new DOMException("", name)));
      const root = mount();
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => words(root)).toBe(text);
      giveMicrophone(() => Promise.resolve(createMicrophone()));
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => root.dataset.status).toBe("running");
    });

    test("gives the sound while a person speaks, and waits for the app to finish", async () => {
      const heard: Blob[] = [];
      const { promise, resolve: written } = Promise.withResolvers<void>();
      const onRecord = vi.fn();
      const { root } = await listen({
        onRecord,
        onListen: async (sound) => {
          for await (const piece of sound) heard.push(piece);
          await promise;
        },
      });
      await expect.poll(() => heard.length).toBeGreaterThan(1);
      expect(root.dataset.status).toBe("running");
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => onRecord.mock.calls.length).toBe(1);
      expect(root.dataset.status).toBe("writing");
      written();
      await expect.poll(() => root.dataset.status).toBe("idle");
      const [whole] = onRecord.mock.calls[0] as [Blob];
      expect(whole.size).toBe(heard.reduce((size, piece) => size + piece.size, 0));
    });

    test.each([
      ["finishes", () => Promise.resolve(), "idle"],
      ["fails", () => Promise.reject(new Error("offline")), "failed"],
    ])("stops recording when the app %s first", async (_, answer, status) => {
      const { promise, resolve: end } = Promise.withResolvers<void>();
      const { root, stream } = await listen({ onListen: () => promise.then(answer) });
      end();
      await expect.poll(() => root.dataset.status).toBe(status);
      expect(isRecording(stream)).toBe(false);
    });

    test("tells the app when a person drops the sound", async () => {
      let given!: AbortSignal;
      const { root } = await listen({
        onListen: (_, signal) => {
          given = signal;
          return new Promise(() => {});
        },
      });
      await userEvent.keyboard("{Escape}");
      expect(given.aborted).toBe(true);
      expect(root.dataset.status).toBe("idle");
    });

    test("says when the app could not write it down", async () => {
      const { root } = await listen({ onRecord: () => Promise.reject(new Error("offline")) });
      await userEvent.click(part(root, "toggle"));
      await expect.poll(() => words(root)).toBe("That did not work. Try again");
    });
  });
}

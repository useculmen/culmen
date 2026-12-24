import spec from "@culmen/core/specs/audio-clip";
import { describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface AudioClipContract extends StaticContract<typeof spec> {
  "aria-label": string;
  src: string;
  duration?: number;
  peaks?: readonly number[];
  transcript?: string;
}

export type Render = (props: AudioClipContract, container: HTMLElement) => () => void;

const letter = (text: string) => [...text].map((one) => one.charCodeAt(0));
const four = (value: number) => [0, 8, 16, 24].map((shift) => (value >> shift) & 255);

const silence = (seconds: number) => {
  const samples = 8000 * seconds;
  const head = [
    ...letter("RIFF"),
    ...four(36 + samples),
    ...letter("WAVEfmt "),
    ...four(16),
    1,
    0,
    1,
    0,
    ...four(8000),
    ...four(8000),
    1,
    0,
    8,
    0,
    ...letter("data"),
    ...four(samples),
  ];
  return URL.createObjectURL(
    new Blob([new Uint8Array(head), new Uint8Array(samples).fill(128)], { type: "audio/wav" }),
  );
};

const parts = (root: HTMLElement) => ({
  audio: root.querySelector("audio")!,
  play: root.querySelector<HTMLButtonElement>(".culmen-audio-clip__play")!,
  position: root.querySelector<HTMLInputElement>("input")!,
  time: root.querySelector(".culmen-audio-clip__time")!,
  speed: root.querySelector<HTMLButtonElement>(".culmen-audio-clip__speed")!,
});

export const renderAudioClipMarkup: Render = ({ class: name }, container) =>
  renderMarkup(spec)(name === undefined ? {} : { class: name }, container);

export function describeAudioClip(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, AudioClipContract>(
    spec,
    render,
    {
      "aria-label": "Voice message",
      src: "/voice-message.mp3",
      duration: 42,
      transcript: "The second wait is still too short.",
    },
    renderAudioClipMarkup,
  );
  const src = silence(42);

  describe.runIf(scripted)("AudioClip behavior", () => {
    test("plays, pauses, and pauses the clip that played before", async () => {
      const first = parts(mount({ src }));
      const second = parts(mount({ src, "aria-label": "Another message" }));
      expect(first.audio.preload).toBe("none");
      await userEvent.click(first.play);
      await expect.poll(() => first.audio.paused).toBe(false);
      await expect.poll(() => first.play.getAttribute("aria-label")).toBe("Pause");
      await userEvent.click(second.play);
      await expect.poll(() => first.audio.paused).toBe(true);
      await expect.poll(() => first.play.getAttribute("aria-label")).toBe("Play");
      await userEvent.click(second.play);
      await expect.poll(() => second.audio.paused).toBe(true);
    });

    test("moves by keyboard and says where it is", async () => {
      const { audio, position, time } = parts(mount({ src }));
      await new Promise((resolve) => {
        audio.addEventListener("loadedmetadata", resolve, { once: true });
        audio.preload = "auto";
        audio.load();
      });
      expect(time.textContent).toBe("0:42");
      position.focus();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}");
      await expect.poll(() => position.getAttribute("aria-valuetext")).toBe("0:05 of 0:42");
      expect(audio.currentTime).toBeCloseTo(5);
      expect(time.textContent).toBe("0:05");
    });

    test("changes the speed", async () => {
      const { audio, speed } = parts(mount({ src }));
      await userEvent.click(speed);
      expect(audio.playbackRate).toBe(1.5);
      expect(speed.getAttribute("aria-label")).toBe("Speed, 1.5×");
      await userEvent.click(speed);
      await userEvent.click(speed);
      expect(audio.playbackRate).toBe(1);
    });

    test("says that a recording does not play and keeps the transcript", async () => {
      const root = mount({ src: "data:audio/wav;base64,AAAA", transcript: "Hello from Lisbon" });
      const { play } = parts(root);
      await userEvent.click(play);
      await expect
        .poll(() => root.querySelector(".culmen-audio-clip__error")?.textContent)
        .toBe("This recording does not play here");
      expect(root.querySelector("details")!.textContent).toContain("Hello from Lisbon");
    });

    test("tries again from the same place after a fault", async () => {
      const root = mount({ src, duration: 42 });
      const { audio, play, position } = parts(root);
      position.focus();
      await userEvent.keyboard("{ArrowRight}");
      audio.dispatchEvent(new Event("error"));
      await expect.poll(() => root.querySelector(".culmen-audio-clip__error")).not.toBeNull();
      await userEvent.click(play);
      await expect.poll(() => audio.paused).toBe(false);
      await expect.poll(() => root.querySelector(".culmen-audio-clip__error")).toBeNull();
      await expect.poll(() => audio.currentTime).toBeGreaterThanOrEqual(5);
      audio.pause();
    });

    test("keeps room for the position where the clip is as wide as its content", () => {
      const root = mount({ src, duration: 42 });
      root.parentElement!.style.inlineSize = "fit-content";
      expect(parts(root).position.getBoundingClientRect().width).toBeGreaterThan(150);
      root.parentElement!.style.inlineSize = "15rem";
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      root.parentElement!.style.inlineSize = "";
    });
  });
}

import { expect, test, vi } from "vitest";
import {
  clipKeyStep,
  clipPercent,
  formatClipTime,
  nextRate,
  playClip,
  releaseClip,
  wavePath,
  waveWidth,
} from "./audio-clip.ts";

test("writes the time of a clip", () => {
  expect([0, 7.9, 65, 3671, Number.NaN, Infinity, -2].map(formatClipTime)).toEqual([
    "0:00",
    "0:07",
    "1:05",
    "1:01:11",
    "0:00",
    "0:00",
    "0:00",
  ]);
});

test("draws the loudest peak of each part as a bar inside the frame", () => {
  expect(wavePath([])).toBe("");
  expect(wavePath([0, 1])).toBe("M0 14.72h3v2.56h-3zM5 0h3v32h-3z");
  expect(wavePath([0.1, -0.5, 3, Number.NaN], 2)).toBe("M0 8h3v16h-3zM5 0h3v32h-3z");
  expect(waveWidth([0, 1])).toBe(8);
  expect(wavePath(Array.from({ length: 5000 }, () => 0.5)).match(/M/g)).toHaveLength(48);
});

test("steps through the speeds and starts again", () => {
  expect(nextRate(1)).toBe(1.5);
  expect(nextRate(2)).toBe(1);
  expect(nextRate(1.2)).toBe(1.5);
});

const player = (refusal?: Error) => {
  const calls: string[] = [];
  return {
    calls,
    currentTime: 0,
    playbackRate: 1,
    pause: () => void calls.push("pause"),
    load: () => void calls.push("load"),
    play: () => (refusal ? Promise.reject(refusal) : Promise.resolve()),
  };
};

const play = (one: ReturnType<typeof player>, retryAt?: number, unsupported = () => {}) =>
  playClip(one as unknown as HTMLAudioElement, { rate: 1.5, retryAt }, unsupported);

test("pauses the clip that played before, unless it has gone", () => {
  const first = player();
  const second = player();
  play(first);
  play(first);
  expect(first.calls).toEqual([]);
  play(second);
  expect(first.calls).toEqual(["pause"]);
  releaseClip(second as unknown as HTMLAudioElement);
  play(first);
  expect(second.calls).toEqual([]);
});

test("tries again from the same place, and reports a recording it cannot play", async () => {
  const unsupported = vi.fn();
  const broken = player(new DOMException("", "NotSupportedError"));
  play(broken, 7, unsupported);
  expect([broken.calls, broken.currentTime, broken.playbackRate]).toEqual([["load"], 7, 1.5]);
  await expect.poll(() => unsupported.mock.calls.length).toBe(1);
});

test("steps five seconds by the arrow keys and says how far the clip has got", () => {
  vi.stubGlobal("getComputedStyle", () => ({ direction: "rtl" }));
  const control = {} as Element;
  expect(["ArrowRight", "ArrowLeft", "Home"].map((key) => clipKeyStep(key, control))).toEqual([
    -5,
    5,
    undefined,
  ]);
  vi.unstubAllGlobals();
  expect([clipPercent(3, 12), clipPercent(20, 12), clipPercent(1, 0)]).toEqual([25, 100, 0]);
});

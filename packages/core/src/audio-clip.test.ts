import { expect, test } from "vitest";
import { formatClipTime, nextRate, wavePath, waveWidth } from "./audio-clip.ts";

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

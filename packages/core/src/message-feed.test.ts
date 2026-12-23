import { describe, expect, it } from "vitest";
import { formatDay, isSameDay, messageOffset, readTime, windowMessages } from "./message-feed.ts";

it("places a turn after the turns and gaps before it", () => {
  expect(messageOffset([20, 30, 40], 10, 0)).toBe(0);
  expect(messageOffset([20, 30, 40], 10, 2)).toBe(70);
});

describe("windowMessages", () => {
  const sizes = Array.from({ length: 100 }, () => 50);

  it("keeps the turns in view plus the overscan and sizes the space around them", () => {
    expect(windowMessages(sizes, 10, 600, 200, 2)).toEqual({
      start: 8,
      end: 16,
      before: 480,
      after: 5040,
    });
  });

  it("clamps at both ends", () => {
    expect(windowMessages(sizes, 0, 0, 120, 3)).toMatchObject({ start: 0, end: 6, before: 0 });
    expect(windowMessages(sizes, 0, 4900, 100, 3)).toMatchObject({
      start: 95,
      end: 100,
      after: 0,
    });
    expect(windowMessages([], 0, 0, 100, 3)).toEqual({ start: 0, end: 0, before: 0, after: 0 });
  });
});

it("names the day of a message from where the reader is in time", () => {
  const now = new Date(2026, 9, 14, 9);
  expect(formatDay(new Date(2026, 9, 14, 0, 5), "en", now)).toBe("Today");
  expect(formatDay(new Date(2026, 9, 13, 23, 55), "en", now)).toBe("Yesterday");
  expect(formatDay(new Date(2026, 9, 9), "en", now)).toBe("Friday, October 9");
  expect(formatDay(new Date(2025, 11, 31), "en", now)).toBe("Wednesday, December 31, 2025");
  expect(isSameDay(new Date(2026, 9, 13, 23, 55), new Date(2026, 9, 14, 0, 5))).toBe(false);
});

it("reads a time, and nothing from one that is missing or not a date", () => {
  expect(readTime("2026-10-14T09:05:00Z")?.toISOString()).toBe("2026-10-14T09:05:00.000Z");
  expect([null, undefined, "", "soon"].map(readTime)).toEqual(Array(4).fill(undefined));
});

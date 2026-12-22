import { describe, expect, it } from "vitest";
import { turnOffset, windowConversation } from "./conversation-window.ts";

it("places a turn after the turns and gaps before it", () => {
  expect(turnOffset([20, 30, 40], 10, 0)).toBe(0);
  expect(turnOffset([20, 30, 40], 10, 2)).toBe(70);
});

describe("windowConversation", () => {
  const sizes = Array.from({ length: 100 }, () => 50);

  it("keeps the turns in view plus the overscan and sizes the space around them", () => {
    expect(windowConversation(sizes, 10, 600, 200, 2)).toEqual({
      start: 8,
      end: 16,
      before: 480,
      after: 5040,
    });
  });

  it("clamps at both ends", () => {
    expect(windowConversation(sizes, 0, 0, 120, 3)).toMatchObject({ start: 0, end: 6, before: 0 });
    expect(windowConversation(sizes, 0, 4900, 100, 3)).toMatchObject({
      start: 95,
      end: 100,
      after: 0,
    });
    expect(windowConversation([], 0, 0, 100, 3)).toEqual({ start: 0, end: 0, before: 0, after: 0 });
  });
});

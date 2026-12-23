import { expect, test } from "vitest";
import { swipeStep } from "./media.ts";

test("reads a swipe only when it is long and mostly sideways", () => {
  expect(swipeStep(-80, 10)).toBe(1);
  expect(swipeStep(80, -10)).toBe(-1);
  expect(swipeStep(-30, 0)).toBe(0);
  expect(swipeStep(-80, 70)).toBe(0);
});

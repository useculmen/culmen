import { expect, test } from "vitest";
import { sparklinePaths } from "./sparkline.ts";

test("runs from edge to edge, with the lowest value at the bottom and the highest at the top", () => {
  const paths = sparklinePaths([10, 20]);
  expect(paths.line).toBe("M0,29L100,3");
  expect(paths.area).toBe("M0,29L100,3L100,32L0,32Z");
  expect(paths.end).toBe("M100,3h0");
});

test("draws values that never change through the middle", () => {
  expect(sparklinePaths([5, 5]).line).toBe("M0,16L100,16");
});

test("leaves a gap where a value is missing and marks the last known one", () => {
  const paths = sparklinePaths([1, 2, null, 2, 3, Number.NaN]);
  expect(paths.line.match(/M/g)).toHaveLength(2);
  expect(paths.end).toBe("M80,3h0");
});

test("draws nothing without values", () => {
  expect(sparklinePaths([])).toEqual({ line: "", area: "", end: "" });
});

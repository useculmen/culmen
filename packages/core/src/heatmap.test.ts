import { expect, test } from "vitest";
import { heatmapLayout, type HeatmapOptions } from "./heatmap.ts";

const layout = (rows: [string, string, unknown][], options: Partial<HeatmapOptions> = {}) =>
  heatmapLayout({
    data: rows.map(([x, y, value]) => ({ x, y, value })),
    x: "x",
    y: "y",
    value: "value",
    ...options,
  });

const levels = (result: ReturnType<typeof layout>) =>
  result.rows.map(({ cells }) => cells.map((cell) => cell?.level));

test("keeps the order first seen, leaves a missing cell blank and lets the last row win", () => {
  const result = layout([
    ["b", "two", 1],
    ["a", "one", 9],
    ["b", "two", 5],
    ["b", "one", null],
  ]);
  expect(result.columns).toEqual(["b", "a"]);
  expect(result.rows.map(({ label }) => label)).toEqual(["two", "one"]);
  expect(result.rows.map(({ cells }) => cells.map((cell) => cell?.value))).toEqual([
    [5, undefined],
    [undefined, 9],
  ]);
});

test("puts values that are all equal in the middle step", () => {
  expect(
    levels(
      layout([
        ["a", "one", 4],
        ["b", "one", 4],
      ]),
    ),
  ).toEqual([[3, 3]]);
});

test("scales between a given min and max, and holds values outside them in the end steps", () => {
  const result = layout(
    [
      ["a", "one", -5],
      ["b", "one", 50],
      ["c", "one", 200],
    ],
    { min: 0, max: 100 },
  );
  expect(levels(result)).toEqual([[1, 3, 5]]);
  expect([result.low, result.high]).toEqual([0, 100]);
});

test("steps evenly from the lowest negative value to the highest", () => {
  const result = layout(
    [-10, -6, -2, 2, 6, 10].map((value, index): [string, string, number] => [
      String(index),
      "one",
      value,
    ]),
  );
  expect(levels(result)).toEqual([[1, 2, 3, 4, 5, 5]]);
  expect([result.low, result.high]).toEqual([-10, 10]);
});

test("has no ends without a number", () => {
  const result = layout([["a", "one", "n/a"]], { min: 0 });
  expect([result.low, result.high]).toEqual([undefined, undefined]);
  expect(levels(result)).toEqual([[undefined]]);
});

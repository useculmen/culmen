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

const series = (...values: number[]) =>
  layout(values.map((value, index): [string, string, number] => [String(index), "one", value]));

test("gives values on both sides of zero two steps each, scaled by the largest, around zero", () => {
  const result = series(-40, -21, -20, 0, 1, 20, 21, 35);
  expect(levels(result)).toEqual([[1, 1, 2, 3, 4, 4, 5, 5]]);
  expect([result.low, result.high, result.twoSided]).toEqual([-40, 35, true]);
  expect(levels(series(-8, 8, 40))).toEqual([[2, 4, 5]]);
});

test("keeps five steps of one color for values of one sign, with or without zero", () => {
  expect(levels(series(-10, -8, -6, -4, -2, 0))).toEqual([[1, 2, 3, 4, 5, 5]]);
  expect(levels(series(0, 2, 4, 6, 8, 10))).toEqual([[1, 2, 3, 4, 5, 5]]);
  expect(series(-10, 0).twoSided).toBe(false);
  expect(series(0, 10).twoSided).toBe(false);
});

test("has no ends without a number", () => {
  const result = layout([["a", "one", "n/a"]], { min: 0 });
  expect([result.low, result.high]).toEqual([undefined, undefined]);
  expect(levels(result)).toEqual([[undefined]]);
});

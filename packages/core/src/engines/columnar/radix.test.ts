import { expect, test } from "vitest";
import { lastKey, sortRows, type SortKey } from "./radix.ts";
import { sortKeyOf } from "./sort-key.ts";

const keyOf = (values: Uint32Array, size: number): SortKey => ({
  parts: 1,
  size,
  fill: (_, rows, keys) => {
    for (let at = 0; at < rows.length; at += 1) keys[at] = values[rows[at]!]!;
  },
});

test.each([1, 2, 4800, 4801, 4096 ** 2, 4800 ** 2 + 1, lastKey])(
  "sorts keys below %i and keeps the order of rows that tie",
  (size) => {
    let seed = 3;
    const values = Uint32Array.from({ length: 6000 }, () => {
      seed = (seed * 48_271) % 2_147_483_647;
      return Math.floor((seed / 2_147_483_647) * size);
    });
    values[40] = size - 1;
    const given = Uint32Array.from(values, (_, at) => values.length - 1 - at);
    const wanted = [...given].toSorted((a, b) => values[a]! - values[b]!);
    expect([...sortRows(given, [keyOf(values, size)])]).toEqual(wanted);
    expect([...sortRows(given, [keyOf(values, Infinity)])]).toEqual(wanted);
    expect(given[0]).toBe(values.length - 1);
  },
);

test.each([
  [[2 ** 53, 2 ** 53 + 2, Number.NaN], true, [1, 0, 2]],
  [[Number.NaN, Infinity], false, [1, 0]],
  [[Number.NaN, -Infinity], true, [1, 0]],
  [[0.25, Number.NaN, -3, 7.5], true, [3, 0, 2, 1]],
  [[0.125, 0, -0, 0, -1], false, [4, 1, 2, 3, 0]],
])("sorts %j with missing numbers last", (numbers, isDescending, wanted) => {
  const rows = Uint32Array.from(numbers, (_, at) => at);
  const column = { type: "number" as const, values: Float64Array.from(numbers) };
  expect([...sortRows(rows, [sortKeyOf(column, isDescending, rows)])]).toEqual(wanted);
});

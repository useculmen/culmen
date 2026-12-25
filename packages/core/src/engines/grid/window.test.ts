import { expect, test } from "vitest";
import { createRowLayout } from "./index.ts";

const keys = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => `row-${from + index}`);

const layoutOf = (rows: readonly string[]) => {
  const layout = createRowLayout({ estimate: 10 });
  layout.setRows(rows);
  return layout;
};

test("finds rows by offset among measured and estimated sizes", () => {
  const layout = layoutOf(keys(0, 7));
  expect(layout.measure("row-1", 35)).toBe(true);
  expect(layout.measure("row-1", 35)).toBe(false);
  expect(keys(0, 8).map((_, index) => layout.offsetOf(index))).toEqual([
    0, 10, 45, 55, 65, 75, 85, 95,
  ]);
  expect([-5, 0, 9, 10, 44, 45, 94, 95, 500].map(layout.indexAt)).toEqual([
    0, 0, 0, 1, 1, 2, 6, 6, 6,
  ]);
});

test("renders the rows in view and accounts for the space of the rest", () => {
  const layout = layoutOf(keys(0, 100_000));
  expect(layout.window({ scrollTop: 505, viewportSize: 100, overscan: 2 })).toEqual({
    start: 48,
    end: 63,
    before: 480,
    after: 999_370,
  });
  expect(layoutOf([]).window({ scrollTop: 0, viewportSize: 100, overscan: 2 })).toEqual({
    start: 0,
    end: 0,
    before: 0,
    after: 0,
  });
});

test("holds the reader's place when older rows load above and get measured", () => {
  const layout = layoutOf(keys(50, 100));
  const place = layout.placeAt(123)!;
  expect(place).toEqual({ key: "row-62", offset: 3 });
  layout.setRows(keys(0, 100));
  expect(layout.scrollTopFor(place)).toBe(623);
  layout.measure("row-20", 40);
  expect(layout.scrollTopFor(place)).toBe(653);
  expect(layout.scrollTopFor({ key: "row-20", offset: 90 })).toBe(240);
  expect(layout.scrollTopFor({ key: "gone", offset: 0 })).toBeUndefined();
});

test("starts each row where the row before it ends, whatever the estimate", () => {
  const layout = createRowLayout({ estimate: 33.3 });
  const rows = keys(0, 1000);
  layout.setRows(rows);
  expect(rows.filter((_, index) => layout.indexAt(layout.offsetOf(index)) !== index)).toEqual([]);
});

test("keeps a measured size with its row when the order changes", () => {
  const layout = layoutOf(["a", "b", "c"]);
  layout.measure("c", 30);
  layout.setRows(["c", "a", "b"]);
  expect(layout.offsetOf(1)).toBe(30);
});

test("forgets the sizes of rows that left once there are many", () => {
  const layout = layoutOf([]);
  for (const key of keys(0, 1200)) layout.measure(key, 30);
  layout.setRows(keys(300, 1200));
  layout.setRows(keys(0, 300));
  expect(layout.size()).toBe(9000);
  layout.setRows(keys(1100, 1200));
  expect(layout.size()).toBe(3000);
  layout.setRows(keys(0, 100));
  expect(layout.size()).toBe(1000);
});

test("finds the place of a row that leaves among the rows that stay", () => {
  const layout = layoutOf(keys(0, 10));
  const place = { key: "row-4", offset: 3 };
  expect(layout.placeAmong(place, keys(2, 6), 100)).toBe(place);
  expect(layout.placeAmong(place, ["row-1", "row-6"], 100)).toEqual({ key: "row-6", offset: -17 });
  expect(layout.placeAmong(place, ["row-1", "row-9"], 20)).toEqual({ key: "row-9", offset: 0 });
  expect(layout.placeAmong(place, ["row-1"], 100)).toEqual({ key: "row-1", offset: 33 });
  expect(layout.placeAmong(place, [], 100)).toBe(place);
});

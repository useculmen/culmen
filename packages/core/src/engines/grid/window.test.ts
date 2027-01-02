import { expect, test } from "vitest";
import { createRowKeys, createRowLayout } from "./index.ts";

const keys = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => `row-${from + index}`);

const layoutOf = (rows: readonly string[]) => createRowLayout({ estimate: 10 }).withRows(rows);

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
  const longer = layout.withRows(keys(0, 100));
  expect(longer.scrollTopFor(place)).toBe(623);
  longer.measure("row-20", 40);
  expect(longer.scrollTopFor(place)).toBe(653);
  expect(longer.scrollTopFor({ key: "row-20", offset: 90 })).toBe(240);
  expect(longer.scrollTopFor({ key: "gone", offset: 0 })).toBeUndefined();
});

test("starts each row where the row before it ends, whatever the estimate", () => {
  const rows = keys(0, 1000);
  const layout = createRowLayout({ estimate: 33.3 }).withRows(rows);
  expect(rows.filter((_, index) => layout.indexAt(layout.offsetOf(index)) !== index)).toEqual([]);
});

test("keeps a measured size with its row when the order changes", () => {
  const layout = layoutOf(["a", "b", "c"]);
  layout.measure("c", 30);
  expect(layout.withRows(["c", "a", "b"]).offsetOf(1)).toBe(30);
});

test("forgets the sizes of rows that left once there are many", () => {
  const layout = layoutOf([]);
  for (const key of keys(0, 1200)) layout.measure(key, 30);
  const first = layout.withRows(keys(300, 1200)).withRows(keys(0, 300));
  expect(first.size()).toBe(9000);
  const last = first.withRows(keys(1100, 1200));
  expect(last.size()).toBe(3000);
  expect(last.withRows(keys(0, 100)).size()).toBe(1000);
});

test("finds the place of a row that leaves among the rows that stay", () => {
  const layout = layoutOf(keys(0, 10));
  const place = { key: "row-4", offset: 3 };
  expect(layout.placeAmong(place, layoutOf(keys(2, 6)), 100)).toBe(place);
  expect(layout.placeAmong(place, layoutOf(["row-1", "row-6"]), 100)).toEqual({
    key: "row-6",
    offset: -17,
  });
  expect(layout.placeAmong(place, layoutOf(["row-1", "row-9"]), 20)).toEqual({
    key: "row-9",
    offset: 0,
  });
  expect(layout.placeAmong(place, layoutOf(["row-1"]), 100)).toEqual({ key: "row-1", offset: 33 });
  expect(layout.placeAmong(place, layoutOf([]), 100)).toBe(place);
});

test("rows that come and go at the ends read as they do from the start", () => {
  let seed = 7;
  const random = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  const sizes = new Map<string, number>();
  let rows = keys(0, 40);
  let next = 40;
  let layout = layoutOf(rows);
  for (let step = 0; step < 2000; step += 1) {
    const last = layout;
    const lastRows = rows;
    const isOther = random(20) === 0;
    rows = isOther
      ? rows.filter(() => random(8) > 0)
      : [...rows.slice(random(4)), ...keys(next, (next += random(5)))];
    layout = layout.withRows(rows);
    for (const key of [rows[random(rows.length)]!, rows.at(-1)!]) {
      sizes.set(key, 5 + random(60) / 4);
      layout.measure(key, sizes.get(key)!);
    }
    const tops = rows.reduce((all, key) => [...all, all.at(-1)! + (sizes.get(key) ?? 10)], [0]);
    expect([...rows, ""].map((_, index) => layout.offsetOf(index))).toEqual(tops);
    expect(rows.map(layout.indexOf)).toEqual(rows.map((_, index) => index));
    const offset = random(Math.ceil(tops.at(-1)!));
    expect(layout.indexAt(offset)).toBe(tops.findLastIndex((top) => top <= offset));
    expect(layout.size()).toBe(tops.at(-1));
    const place = last.placeAt(random(last.size()))!;
    const among = last.placeAmong(place, layout, 1000);
    expect(rows.includes(among.key)).toBe(true);
    if (!rows.includes(place.key)) expect(lastRows).toContain(among.key);
  }
});

test("reads the key of a row once while the rows slide", () => {
  const rowKeys = createRowKeys();
  const rows = keys(0, 50).map((id) => ({ id }));
  const asked: string[] = [];
  const keyOf = ({ id }: { id: string }) => {
    asked.push(id);
    return id;
  };
  rowKeys(rows, keyOf);
  asked.length = 0;
  const slid = [...rows.slice(3, 48), { id: "other" }, { id: "last" }];
  expect(rowKeys(slid, keyOf)).toEqual(slid.map(({ id }) => id));
  expect(asked).toEqual(["row-3", "other", "last"]);
  let end = "!";
  const keyWithEnd = ({ id }: { id: string }) => id + end;
  expect(rowKeys(slid, keyWithEnd)[1]).toBe("row-4!");
  end = "?";
  expect(rowKeys(slid, keyWithEnd)[1]).toBe("row-4?");
});

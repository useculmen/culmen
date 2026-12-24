import { expect, test } from "vitest";
import { keepEqual, keepEqualItems } from "./keep-equal.ts";

const last = {
  rows: [
    { id: "a", tags: ["x"] },
    { id: "b", tags: ["y"] },
  ],
  total: 2,
};

test("returns the last value when the next one is equal", () => {
  expect(keepEqual(last, structuredClone(last))).toBe(last);
});

test("keeps the parts that did not change", () => {
  const next = structuredClone(last);
  next.rows[1]!.tags.push("z");
  const kept = keepEqual(last, next);
  expect(kept).toEqual(next);
  expect(kept.rows[0]).toBe(last.rows[0]);
  expect(kept.rows[1]).not.toBe(last.rows[1]);
});

test.each([
  ["a missing key", { a: 1, b: undefined }, { a: 1 }],
  ["another key", { a: undefined }, { b: undefined }],
  ["a shorter list", [1, 2], [1]],
  ["a list in place of an object", { 0: 1 }, [1]],
  ["another class", { a: 1 }, new Date(0)],
])("takes the next value for %s", (_name, before, next) => {
  expect(keepEqual<unknown>(before, next)).toStrictEqual(next);
});

const entries = ["a", "b", "b", "c"].map((title) => ({ title }));

test("keeps equal items when the first one leaves and another joins", () => {
  const next = [...structuredClone(entries.slice(1)), { title: "d" }];
  const kept = keepEqualItems(entries, next);
  expect(kept).toEqual(next);
  expect(kept.map((item) => entries.indexOf(item))).toEqual([1, 2, 3, -1]);
});

test("compares only items that look alike when a long list is replaced", () => {
  let reads = 0;
  const row = (title: string) => ({
    title,
    get detail() {
      reads++;
      return "";
    },
  });
  const rows = (name: string) => Array.from({ length: 500 }, (_, at) => row(`${name} ${at}`));
  const next = rows("new");
  expect(keepEqualItems(rows("old"), next)).toEqual(next);
  expect(reads).toBeLessThan(5000);
});

test("adds an item that is equal to one the list still holds", () => {
  const added = { title: "c" };
  expect(keepEqualItems(entries, [...entries, added]).at(-1)).toBe(added);
});

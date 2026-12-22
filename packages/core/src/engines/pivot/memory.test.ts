import { expect, test, vi } from "vitest";
import { createMemoryPivot, type PivotLayout, type PivotQuery } from "./index.ts";

const { signal } = new AbortController();

const query = (layout: Partial<PivotQuery>): PivotQuery => ({
  rows: [],
  columns: [],
  measures: [{ key: "total", summary: "sum" }],
  filters: [],
  ...layout,
});

const orders = [
  { city: "Oslo", year: 2025, total: 10 },
  { city: "Oslo", year: 2026, total: 5 },
  { city: "Osaka", year: 2026, total: 7 },
  { city: "Osaka", year: 2026, total: null },
  { city: "", year: 2026, total: 1 },
];

const ask = (layout: Partial<PivotQuery>) =>
  createMemoryPivot({ rows: orders }).query(query(layout), signal);

test("gives a cell for each group of rows and columns, with the totals of both", async () => {
  expect(await ask({ rows: ["city"], columns: ["year"] })).toEqual([
    { row: [], column: [], values: [23] },
    { row: [], column: [2025], values: [10] },
    { row: [], column: [2026], values: [13] },
    { row: ["Oslo"], column: [], values: [15] },
    { row: ["Oslo"], column: [2025], values: [10] },
    { row: ["Oslo"], column: [2026], values: [5] },
    { row: ["Osaka"], column: [], values: [7] },
    { row: ["Osaka"], column: [2026], values: [7] },
    { row: [null], column: [], values: [1] },
    { row: [null], column: [2026], values: [1] },
  ]);
});

test("groups inside a group, with the total of each", async () => {
  expect(
    await ask({ rows: ["year", "city"], measures: [{ key: "total", summary: "max" }] }),
  ).toEqual([
    { row: [], column: [], values: [10] },
    { row: [2025], column: [], values: [10] },
    { row: [2025, "Oslo"], column: [], values: [10] },
    { row: [2026], column: [], values: [7] },
    { row: [2026, "Oslo"], column: [], values: [5] },
    { row: [2026, "Osaka"], column: [], values: [7] },
    { row: [2026, null], column: [], values: [1] },
  ]);
});

test("gives the total of each group of columns too", async () => {
  const cells = await ask({ columns: ["year", "city"] });
  expect(cells).toHaveLength(7);
  expect(cells).toContainEqual({ row: [], column: [2026], values: [13] });
  expect(cells).toContainEqual({ row: [], column: [2026, "Osaka"], values: [7] });
});

test("puts every kind of missing value in one group and counts none of them", async () => {
  const values = [null, undefined, "", Number.NaN, new Date(Number.NaN), [], 5n];
  const rows = values.map((total) => ({ total, city: total }));
  const measures = (["count", "sum"] as const).map((summary) => ({ key: "total", summary }));
  expect(
    await createMemoryPivot({ rows }).query(query({ rows: ["city"], measures }), signal),
  ).toEqual([
    { row: [], column: [], values: [1, 5] },
    { row: [null], column: [], values: [0, null] },
    { row: ["5"], column: [], values: [1, 5] },
  ]);
});

test("leaves missing values out of every summary", async () => {
  const measures = (["sum", "count", "average", "min", "max"] as const).map((summary) => ({
    key: "total",
    summary,
  }));
  expect(await ask({ measures })).toEqual([{ row: [], column: [], values: [23, 4, 5.75, 1, 10] }]);
  const none = await createMemoryPivot({ rows: [{ total: null }] }).query(
    query({ measures }),
    signal,
  );
  expect(none).toEqual([{ row: [], column: [], values: [null, 0, null, null, null] }]);
});

test("summarizes only the rows that match the filters", async () => {
  const filters = [{ key: "city", operator: "is", values: ["Osaka"] }] as const;
  expect(await ask({ rows: ["city"], filters })).toEqual([
    { row: [], column: [], values: [7] },
    { row: ["Osaka"], column: [], values: [7] },
  ]);
  const nothing = [{ key: "city", operator: "is", values: ["Paris"] }] as const;
  expect(await ask({ rows: ["city"], columns: ["year"], filters: nothing })).toEqual([
    { row: [], column: [], values: [null] },
  ]);
});

test("groups dates and derived values through getValue", async () => {
  const source = createMemoryPivot({
    rows: [{ at: new Date("2026-03-04") }, { at: new Date("2026-03-09") }],
    getValue: ({ at }, key) => (key === "month" ? at.toISOString().slice(0, 7) : at),
  });
  const measures = [{ key: "at", summary: "count" }] as const;
  expect(await source.query(query({ rows: ["month", "at"], measures }), signal)).toMatchObject([
    { row: [], values: [2] },
    { row: ["2026-03"], values: [2] },
    { row: ["2026-03", "2026-03-04T00:00:00.000Z"], values: [1] },
    { row: ["2026-03", "2026-03-09T00:00:00.000Z"], values: [1] },
  ]);
});

const large = Array.from({ length: 100_000 }, (_, at) => ({
  id: `order-${at}`,
  city: `City ${at % 50}`,
  year: 2020 + (at % 7),
  total: at % 1000,
}));

const layouts: [string, PivotLayout][] = [
  [
    "a few groups",
    { rows: ["city"], columns: ["year"], measures: [{ key: "total", summary: "sum" }] },
  ],
  [
    "a group for each row",
    { rows: ["id"], columns: [], measures: [{ key: "total", summary: "sum" }] },
  ],
];

test.each(layouts)("lets other work run while it makes %s of 100,000 rows", async (_, layout) => {
  const turn = vi.fn();
  const timer = setInterval(turn);
  const cells = await createMemoryPivot({ rows: large }).query(query(layout), signal);
  clearInterval(timer);
  expect(cells[0]).toEqual({ row: [], column: [], values: [49_950_000] });
  expect(turn.mock.calls.length).toBeGreaterThan(2);
});

test("stops when its answer is no longer wanted", async () => {
  const controller = new AbortController();
  const getValue = vi.fn(() => 1);
  const answer = createMemoryPivot({ rows: large, getValue }).query(query({}), controller.signal);
  controller.abort();
  await expect(answer).rejects.toThrow("aborted");
  expect(getValue.mock.calls.length).toBeLessThan(large.length);
});

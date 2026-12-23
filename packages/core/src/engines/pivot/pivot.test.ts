import { expect, test } from "vitest";
import { pivotTableMessages } from "../../messages/pivot-table.ts";
import { translateGroup } from "../../translate.ts";
import { headerBands } from "../grid/index.ts";
import {
  addMeasure,
  createMemoryPivot,
  createPivot,
  moveBy,
  mostPivotColumns,
  placeOnAxis,
  pivotColumnKey,
  type PivotField,
  type PivotLayout,
  type PivotLine,
  type PivotSettings,
  type PivotSource,
} from "./index.ts";

const orders = [
  { team: "Web", status: "done", year: 2025, total: 10 },
  { team: "Web", status: "todo", year: 2026, total: 5 },
  { team: "Data", status: "todo", year: 2026, total: 7 },
  { team: "Data", status: "todo", year: 2025, total: 2 },
  { team: "Data", status: null, year: 2025, total: 30 },
];

const fields: PivotField[] = [
  { key: "team", label: "Team" },
  {
    key: "status",
    label: "Status",
    options: [
      { value: "todo", label: "To do" },
      { value: "done", label: "Done" },
    ],
  },
  { key: "year", label: "Year", format: String },
  { key: "total", label: "Total", type: "number" },
];

const sum = { key: "total", summary: "sum" } as const;

const layout: PivotLayout = { rows: ["team"], columns: ["year"], measures: [sum] };

const { signal } = new AbortController();

const open = (given: Partial<PivotSettings> = {}) => {
  const settings: PivotSettings = {
    source: createMemoryPivot({ rows: orders }),
    fields,
    layout,
    filters: [],
    sort: null,
    locale: "en",
    ...given,
  };
  const pivot = createPivot(settings, translateGroup(pivotTableMessages, "en"));
  const page = (collapsedGroups: string[] = []) =>
    pivot.rows.query({ filters: [], sorts: [], offset: 0, limit: 100, collapsedGroups }, signal);
  const read = async (collapsedGroups?: string[]) => {
    const { rows } = await page(collapsedGroups);
    const { columns } = pivot.table();
    const text = (line: PivotLine) =>
      columns.map((column) => {
        const value = column.value!(line);
        return column.format ? column.format(value, line) : value;
      });
    return rows.map(({ data }) => text(data));
  };
  return {
    pivot,
    page,
    read,
    update: (next: Partial<PivotSettings>) => pivot.update({ ...settings, ...next }),
    headers: () =>
      pivot.table().columns.map(({ bands = [], header }) => [...bands, header].join("/")),
  };
};

test("draws a line for each group, a column for each value and both totals", async () => {
  const { read, headers } = open();
  expect(await read()).toEqual([
    ["Data", 32, 7, 39],
    ["Web", 10, 5, 15],
    ["Total", 42, 12, 54],
  ]);
  expect(headers()).toEqual(["Team", "2025", "2026", "Total"]);
});

test("puts groups in the order of the options, with missing values last", async () => {
  const { read, page, pivot } = open({
    layout: { ...layout, rows: ["team", "status"], columns: [] },
  });
  const lines = [
    ["Data", 39],
    ["To do", 9],
    ["None", 30],
    ["Web", 15],
    ["To do", 5],
    ["Done", 10],
    ["Total", 54],
  ];
  expect(await read()).toEqual(lines);
  expect(pivot.openGroups()).toEqual(['["Data"]', '["Web"]']);
  expect(await read(['["Data"]'])).toEqual([lines[0], ...lines.slice(3)]);
  expect((await page(['["Data"]'])).rows.map(({ outline }) => outline)).toEqual([
    { level: 1, isOpen: false },
    { level: 1, isOpen: true },
    { level: 2 },
    { level: 2 },
    { level: 1, isTotal: true },
  ]);
});

test("sorts every level by a column, and keeps the total last", async () => {
  const { read, update } = open();
  await read();
  update({ sort: { key: pivotColumnKey([2026], sum), direction: "ascending" } });
  expect((await read()).map(([label]) => label)).toEqual(["Web", "Data", "Total"]);
  update({ sort: { key: "group", direction: "descending" } });
  expect((await read()).map(([label]) => label)).toEqual(["Web", "Data", "Total"]);
});

test("names each column under its group, with the total of a group that has several", async () => {
  const measures = [sum, { key: "total", summary: "count" }] as const;
  const { read, headers, pivot } = open({
    layout: { rows: [], columns: ["year", "team"], measures: [sum] },
  });
  await read();
  expect(headers()).toEqual([
    "Group",
    "2025/Data",
    "2025/Web",
    "2025/Total",
    "2026/Data",
    "2026/Web",
    "2026/Total",
    "Total",
  ]);
  expect(headerBands(pivot.table().columns)).toMatchObject([
    [
      { label: "", start: 1, count: 1 },
      { label: "2025", start: 2, count: 3 },
      { label: "2026", start: 5, count: 3 },
      { label: "", start: 8, count: 1 },
    ],
  ]);
  const both = open({ layout: { ...layout, columns: [], measures } });
  await both.read();
  expect(both.headers()).toEqual(["Team", "Sum of Total", "Count of Total"]);
});

test("shows a limited number of columns, always with the total, and says how many are left", async () => {
  const rows = Array.from({ length: 500 }, (_, at) => ({ year: at, total: 1 }));
  const { read, pivot } = open({
    source: createMemoryPivot({ rows }),
    layout: { rows: [], columns: ["year"], measures: [sum] },
  });
  const [total] = await read();
  expect(pivot.table().columns).toHaveLength(mostPivotColumns + 1);
  expect(total!.at(-1)).toBe(500);
  expect(pivot.table().leftOut).toBe(501 - mostPivotColumns);
});

test("orders a group for each of 100,000 rows while other work runs", async () => {
  const rows = Array.from({ length: 100_000 }, (_, at) => ({ team: `T${99_999 - at}`, total: 1 }));
  const { page, pivot } = open({ source: createMemoryPivot({ rows }) });
  let turns = 0;
  const timer = setInterval(() => (turns += 1));
  const found = await page();
  clearInterval(timer);
  expect(found.total).toBe(100_001);
  expect(found.rows[0]!.id).toBe('["T0"]');
  expect(pivot.table().columns.at(-1)!.value!(found.rows[0]!.data)).toBe(1);
  expect(turns).toBeGreaterThan(5);
});

test("drops an answer that a newer layout has replaced", async () => {
  const memory = createMemoryPivot({ rows: orders });
  const answers: (() => void)[] = [];
  const source: PivotSource = {
    query: (query) =>
      new Promise((resolve) => answers.push(() => resolve(memory.query(query, signal)))),
  };
  const { pivot, page, read, update, headers } = open({ source });
  const old = page();
  update({ source, layout: { ...layout, rows: ["status"] } });
  const next = read();
  answers[1]!();
  expect((await next).map(([label]) => label)).toEqual(["To do", "Done", "None", "Total"]);
  answers[0]!();
  await expect(old).rejects.toThrow("aborted");
  expect(headers()[0]).toBe("Status");
  expect(pivot.table().rows.groups).toHaveLength(3);
});

test("asks again after a failure", async () => {
  const memory = createMemoryPivot({ rows: orders });
  let isDown = true;
  const { read } = open({
    source: {
      query: async (query, asked) => {
        if (isDown) throw new Error("Down");
        return memory.query(query, asked);
      },
    },
  });
  await expect(read()).rejects.toThrow("Down");
  isDown = false;
  expect(await read()).toHaveLength(3);
});

test("changes a layout without mutating it", () => {
  const moved = placeOnAxis(layout, "year", "rows");
  expect(moved).toEqual({ ...layout, rows: ["team", "year"], columns: [] });
  expect(moveBy(moved, "rows", 1, -1).rows).toEqual(["year", "team"]);
  expect(moveBy(moved, "rows", 1, 1).rows).toEqual(["team", "year"]);
  expect(addMeasure(layout, fields[3]!).measures).toEqual([
    sum,
    { key: "total", summary: "count" },
  ]);
  expect(addMeasure(layout, fields[0]!).measures.at(-1)).toEqual({ key: "team", summary: "count" });
});

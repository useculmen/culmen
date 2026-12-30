import { expect, test, vi } from "vitest";
import { createChange } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import type { ExportRow } from "../export/index.ts";
import {
  createGrid,
  createMemoryRows,
  type GridColumn,
  type GridPage,
  type GridQuery,
  type GridSettings,
  type RowSource,
} from "./index.ts";

interface Task {
  id: string;
  title: string;
  points: number | null;
  due: string;
  status: string;
  tags?: { name: string };
}

const task = (at: number): Task => ({
  id: `t${at}`,
  title: `Task ${at}`,
  points: at % 7,
  due: "2026-12-01",
  status: at % 2 === 0 ? "todo" : "done",
});

const columns: GridColumn<Task>[] = [
  { key: "id", header: "Id", width: 5 },
  { key: "title", header: "Title", editable: true, bands: ["Work"] },
  { key: "points", header: "Points", type: "number", editable: true },
  { key: "due", header: "Due", type: "date" },
  {
    key: "status",
    header: "Status",
    options: [
      { value: "todo", label: "To do" },
      { value: "done", label: "Done" },
    ],
  },
];

const memory = (count: number) =>
  createMemoryRows({
    rows: Array.from({ length: count }, (_, at) => task(at)),
    getRowId: ({ id }) => id,
  });

const open = (source: RowSource<Task>, settings: Partial<GridSettings<Task>> = {}) => {
  const grid = createGrid<Task>(
    { source, columns, ...settings },
    { t: translateGroup(dataGridMessages, "en"), locale: () => "en" },
  );
  grid.measure({ size: 100, rowSize: 10 });
  grid.connect();
  return grid;
};

const read = async (
  grid: ReturnType<typeof open>,
  rows: "all" | "selected" = "all",
  signal = new AbortController().signal,
) => {
  const table = grid.exportTable(grid.exportRequest("xlsx", rows, "Tasks"));
  const found: ExportRow[] = [];
  const pages: number[] = [];
  for await (const page of table.pages(signal)) {
    pages.push(page.length);
    found.push(...page);
  }
  return { table, rows: found, pages, ids: found.map(({ cells }) => cells[0]) };
};

const reject = (edits: readonly unknown[]) =>
  Promise.resolve(edits.map(() => ({ status: "rejected" as const, message: "No." })));

test("reads every row that matches, 1,000 at a time and in order", async () => {
  const rows = memory(5000);
  const query = vi.fn(rows.query);
  const grid = open(
    { ...rows, query },
    {
      filters: [{ key: "status", operator: "is", values: ["done"] }],
      sorts: [{ key: "id", direction: "descending" }],
    },
  );
  query.mockClear();
  const { table, ids, pages } = await read(grid);
  expect(pages).toEqual([1000, 1000, 500]);
  expect(query.mock.calls.map(([{ offset, limit }]) => [offset, limit])).toEqual([
    [0, 1000],
    [1000, 1000],
    [2000, 500],
  ]);
  expect(table.total).toBe(2500);
  expect([ids[0], ids.at(-1), new Set(ids).size]).toEqual(["t4999", "t1", 2500]);
});

test("says what each column holds", async () => {
  const grid = open(memory(1), { columnWidths: { points: 9 } });
  const { table, rows } = await read(grid);
  expect(table).toMatchObject({
    name: "Tasks",
    columns: [
      { key: "id", header: "Id", align: "start", width: 5 },
      { key: "title", header: "Work, Title", align: "start" },
      { key: "points", header: "Points", align: "end", width: 9 },
      { key: "due", header: "Due", type: "date" },
      { key: "status", header: "Status" },
    ],
  });
  expect(table.columns[1]).not.toHaveProperty("width");
  expect(rows).toEqual([{ cells: ["t0", "Task 0", 0, new Date("2026-12-01"), "To do"] }]);
});

test("follows the order of the columns and leaves out one that is not exported", async () => {
  const [id, title, points] = columns as [GridColumn<Task>, GridColumn<Task>, GridColumn<Task>];
  const grid = open(memory(1), {
    columns: [id, { ...title, exportValue: false }, points],
    columnOrder: ["points", "title", "id"],
  });
  const { table, rows } = await read(grid);
  expect(table.columns.map(({ key }) => key)).toEqual(["points", "id"]);
  expect(rows[0]!.cells).toEqual([0, "t0"]);
});

test("puts closed groups in, each under its label", async () => {
  const grid = open(memory(10), { groupBy: "status", collapsedGroups: ["todo"] });
  const { table, rows } = await read(grid);
  expect(table.total).toBe(10);
  expect(rows.map(({ kind, cells }) => (kind ? `${kind} ${cells[0]}` : cells[0]))).toEqual([
    "group To do",
    "t0",
    "t2",
    "t4",
    "t6",
    "t8",
    "group Done",
    "t1",
    "t3",
    "t5",
    "t7",
    "t9",
  ]);
});

test("a group goes on over the pages without a second label", async () => {
  const { rows } = await read(open(memory(3000), { groupBy: "status" }));
  expect(rows.flatMap(({ kind, cells }, at) => (kind ? [[at, cells[0]]] : []))).toEqual([
    [0, "To do"],
    [1501, "Done"],
  ]);
});

test("keeps the levels and totals of an outline, and opens what is closed", async () => {
  const query = vi.fn(({ collapsedGroups }: GridQuery): GridPage<Task> => ({
    total: collapsedGroups?.length ? 2 : 3,
    rows: [
      { id: "t0", version: "0", data: task(0), outline: { level: 1, isOpen: true } },
      ...(collapsedGroups?.length
        ? []
        : [{ id: "t1", version: "0", data: task(1), outline: { level: 2 } }]),
      { id: "all", version: "0", data: task(2), outline: { level: 1, isTotal: true } },
    ],
  }));
  const grid = open({ query }, { collapsedGroups: ["t0"] });
  const table = grid.exportTable(grid.exportRequest("xlsx", "all", "Tasks"));
  expect(table.total).toBeNull();
  const { rows } = await read(grid);
  expect(rows.map(({ level, kind }) => [level, kind])).toEqual([
    [1, undefined],
    [2, undefined],
    [1, "total"],
  ]);
});

test("lays edits that are not saved over the rows", async () => {
  const rows = memory(3);
  const [id, title, points] = columns as [GridColumn<Task>, GridColumn<Task>, GridColumn<Task>];
  const grid = open(
    { ...rows, commit: reject },
    {
      columns: [
        id,
        title,
        { ...points, value: (row) => row.points },
        { key: "due", header: "Slug", exportValue: (row) => row.title.toUpperCase() },
      ],
    },
  );
  const type = (key: string, text: string) => {
    grid.activate({ row: 1, key }, createChange("cell-edit"));
    grid.open();
    grid.type(text, false);
    grid.saveEditor(createChange("cell-edit"));
  };
  type("title", "Mine");
  await vi.waitFor(() => expect(grid.problem()?.status).toBe("rejected"));
  type("points", "40");
  const found = await read(grid);
  expect(found.rows.map(({ cells }) => cells)).toEqual([
    ["t0", "Task 0", 0, "TASK 0"],
    ["t1", "Mine", 40, "MINE"],
    ["t2", "Task 2", 2, "TASK 2"],
  ]);
});

test("writes a row once when it moves to a later page", async () => {
  const rows = memory(2000);
  const query = (asked: GridQuery) =>
    asked.offset < 1000
      ? rows.query(asked)
      : { ...rows.query({ ...asked, offset: asked.offset - 1 }), total: 2001 };
  const { ids } = await read(open({ ...rows, query }));
  expect(ids).toHaveLength(2000);
  expect(new Set(ids).size).toBe(2000);
});

test("takes the rows of the range, with every column", async () => {
  const grid = open(memory(50));
  expect(grid.selectedRows()).toBeNull();
  grid.activate({ row: 2, key: "title" }, createChange("cell-edit"));
  grid.extendTo({ row: 4, key: "points" });
  expect(grid.selectedRows()).toBe(3);
  expect(grid.exportRequest("csv", "selected", "Tasks").selection).toEqual(["t2", "t3", "t4"]);
  const { table, rows, ids } = await read(grid, "selected");
  expect(table.total).toBe(3);
  expect(ids).toEqual(["t2", "t3", "t4"]);
  expect(rows[0]!.cells).toHaveLength(5);
});

test("reads the part of a range that is not loaded, and leaves out closed groups", async () => {
  const grid = open(memory(6000), { groupBy: "status", collapsedGroups: ["todo"] });
  grid.activate({ row: 0, key: "id" }, createChange("cell-edit"));
  grid.extendTo({ row: 2500, key: "id" });
  expect(grid.selectedRows()).toBe(2499);
  expect(grid.exportRequest("csv", "selected", "Tasks").selection).toEqual([]);
  const { rows, pages } = await read(grid, "selected");
  expect(pages).toEqual([1001, 1000, 499]);
  expect(rows[0]).toEqual({ cells: ["Done"], kind: "group" });
  expect([rows[1]!.cells[0], rows.at(-1)!.cells[0]]).toEqual(["t1", "t4997"]);
});

test("lists no ids for a selection longer than the rows it holds", () => {
  const rows = [{ id: "t0", version: "0", data: task(0) }];
  const grid = open({ query: () => ({ total: 5_000_000_000, rows }) });
  grid.activate({ row: 0, key: "id" }, createChange("cell-edit"));
  grid.extendTo({ row: 4_999_999_999, key: "id" });
  expect(grid.selectedRows()).toBe(5_000_000_000);
  expect(grid.exportRequest("csv", "selected", "Tasks").selection).toEqual([]);
});

test("does not write other rows than the selected ones when the source changed", async () => {
  const rows = memory(3000);
  let shift = 0;
  const query = vi.fn((asked: GridQuery) => rows.query({ ...asked, offset: asked.offset + shift }));
  const grid = open({ query });
  grid.activate({ row: 0, key: "id" }, createChange("cell-edit"));
  grid.extendTo({ row: 2000, key: "id" });
  shift = 1;
  await expect(read(grid, "selected")).rejects.toThrow("changed");
  expect(grid.selectedRows()).toBeNull();
});

test("works with a server that is slow, caps its pages and has not answered yet", async () => {
  const rows = memory(2500);
  const query = vi.fn(async (asked: GridQuery) => {
    await new Promise((resolve) => setTimeout(resolve));
    return rows.query({ ...asked, limit: Math.min(asked.limit, 400) });
  });
  const grid = open({ query }, { groupBy: "status" });
  const table = grid.exportTable(grid.exportRequest("csv", "all", "Tasks"));
  expect(table.total).toBeNull();
  const { ids, rows: found } = await read(grid);
  expect(ids).toHaveLength(2502);
  expect(found.filter(({ kind }) => kind === "group")).toHaveLength(2);
});

test("says that a source gave fewer rows than its total, and stops when it fails", async () => {
  const rows = memory(3000);
  const short = open({ ...rows, query: (asked) => ({ ...rows.query(asked), total: 3500 }) });
  await expect(read(short)).rejects.toThrow("fewer rows");
  const failing = open({
    query: (asked) => (asked.offset < 1000 ? rows.query(asked) : Promise.reject(new Error("off"))),
  });
  await expect(read(failing)).rejects.toThrow("off");
});

test("passes the signal on and asks for nothing after a cancel", async () => {
  const rows = memory(5000);
  const signals: AbortSignal[] = [];
  const cancel = new AbortController();
  const grid = open({
    query: (asked, signal) => {
      if (asked.limit === 1000) {
        signals.push(signal);
        cancel.abort();
      }
      return rows.query(asked);
    },
  });
  await expect(read(grid, "all", cancel.signal)).rejects.toThrow("abort");
  expect(signals).toEqual([cancel.signal]);
});

test("keeps the filters of the moment it began, and says the same thing twice", async () => {
  const grid = open(memory(20));
  const table = grid.exportTable(grid.exportRequest("csv", "all", "Tasks"));
  grid.toggleSort("id", createChange("sort-press"));
  grid.update({
    source: memory(3),
    columns,
    filters: [{ key: "status", operator: "is", values: ["done"] }],
  });
  const found: unknown[] = [];
  for await (const page of table.pages(new AbortController().signal))
    found.push(...page.map(({ cells }) => cells[0]));
  expect(found).toHaveLength(20);
  grid.announce("Exporting rows");
  const said = grid.state().announcement;
  grid.announce("Exporting rows");
  expect(grid.state().announcement).not.toBe(said);
  expect(grid.state().notice).toBe("");
});

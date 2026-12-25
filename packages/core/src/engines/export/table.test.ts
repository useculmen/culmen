import { expect, test, vi } from "vitest";
import {
  createDataTable,
  dataTableRequest,
  type DataTableColumn,
  type DataTableSource,
} from "../../data-table.ts";
import type { ExportRow, ExportTable } from "./index.ts";
import { dataTableExport, type ExportRowsOf } from "./table.ts";

interface Task {
  id: string;
  name: string;
  team: string | null;
  due: string;
  parts?: Task[];
}

const task = (id: string, team: string | null, due = "2026-03-01", parts?: Task[]): Task => ({
  id,
  name: id.toUpperCase(),
  team,
  due,
  ...(parts && { parts }),
});

const columns: DataTableColumn<Task>[] = [
  { key: "name", header: "Name", width: 12 },
  { key: "team", header: "Team", align: "end" },
  { key: "due", header: "Due", type: "date" },
];

const tableOf = (
  source: Partial<DataTableSource<Task>>,
  {
    selection,
    exportRows,
    widths,
    shown = source.columns ?? columns,
    sort = null,
  }: {
    selection?: string[];
    exportRows?: ExportRowsOf<Task>;
    widths?: Record<string, number>;
    shown?: readonly DataTableColumn<Task>[];
    sort?: { key: string; direction: "ascending" | "descending" } | null;
  } = {},
): ExportTable => {
  const { update, exportSource } = createDataTable<Task>({ defaultSort: sort, defaultPageSize: 2 });
  update({ data: [], columns, getRowId: ({ id }) => id, hasRowIds: true, ...source });
  const rows = selection ? "selected" : "all";
  const request = dataTableRequest(
    { format: "csv", rows, name: "Tasks" },
    {
      columns: shown,
      sort,
      filters: source.filters,
      groupBy: source.groupBy,
      ids: selection ?? [],
      isEveryRow: false,
    },
  );
  return dataTableExport(exportSource(request.rows), {
    request,
    columns: source.columns ?? columns,
    noGroup: "None",
    exportRows,
    widths,
  });
};

const getSubRows = ({ parts }: Task) => parts;

const pagesOf = async ({ pages }: ExportTable, signal = new AbortController().signal) => {
  const read: (readonly ExportRow[])[] = [];
  for await (const page of pages(signal)) read.push(page);
  return read;
};

const outline = async (table: ExportTable) =>
  (await pagesOf(table))
    .flat()
    .map(({ kind, level, cells }) => [kind ?? level ?? "row", cells[0]] as const);

const flat = [task("c", "Web"), task("a", "Ops"), task("d", null), task("b", "Web")];

const tree = [
  task("shop", "Web", "2026-03-01", [
    task("cart", "Web", "2026-03-02", [task("cards", "Ops")]),
    task("api", "Ops"),
  ]),
  task("blog", "Web"),
];

test("exports every row on every page in sort order, with days as dates", async () => {
  const sort = { key: "name", direction: "descending" } as const;
  const table = tableOf(
    { data: flat, columns: columns.map((column) => ({ ...column, sortable: true })) },
    { sort },
  );
  expect(table.name).toBe("Tasks");
  expect(table.total).toBe(4);
  expect(table.columns).toEqual([
    { key: "name", header: "Name" },
    { key: "team", header: "Team", align: "end" },
    { key: "due", header: "Due", type: "date" },
  ]);
  const [rows] = await pagesOf(table);
  expect(rows!.map(({ cells }) => cells[0])).toEqual(["D", "C", "B", "A"]);
  expect(rows![0]).toEqual({ cells: ["D", null, new Date("2026-03-01")] });
});

test("takes the widths a person gave the columns, or their first ones", () => {
  const widths = tableOf({ data: flat }, { widths: { team: 7 } }).columns.map(({ width }) => width);
  expect(widths).toEqual([12, 7, undefined]);
});

test("exports the shown columns in their order, and what exportValue gives", async () => {
  const [name, team, due] = columns as [
    DataTableColumn<Task>,
    DataTableColumn<Task>,
    DataTableColumn<Task>,
  ];
  const own = [
    { ...name, exportValue: ({ id }: Task) => `T-${id}` },
    { ...due, exportValue: false as const },
    team,
  ];
  const table = tableOf({ data: flat, columns: own }, { shown: [own[2]!, own[1]!, own[0]!] });
  expect(table.columns.map(({ key }) => key)).toEqual(["team", "name"]);
  expect((await pagesOf(table))[0]![0]!.cells).toEqual(["Web", "T-c"]);
});

test("puts a row before each group and does not count it", async () => {
  const table = tableOf({ data: flat, groupBy: "team" });
  expect(table.total).toBe(4);
  expect(await outline(table)).toEqual([
    ["group", "Web"],
    ["row", "C"],
    ["row", "B"],
    ["group", "Ops"],
    ["row", "A"],
    ["group", "None"],
    ["row", "D"],
  ]);
  const byDay = tableOf({ data: flat.slice(0, 1), groupBy: "due" });
  expect((await outline(byDay))[0]).toEqual(["group", "2026-03-01"]);
});

test("exports closed nested rows with their level, and the rows above a match", async () => {
  expect(await outline(tableOf({ data: tree, getSubRows }))).toEqual([
    [1, "SHOP"],
    [2, "CART"],
    [3, "CARDS"],
    [2, "API"],
    [1, "BLOG"],
  ]);
  const filters = [{ key: "name", operator: "is", values: ["CARDS"] }] as const;
  expect(await outline(tableOf({ data: tree, getSubRows, filters }))).toEqual([
    [1, "SHOP"],
    [2, "CART"],
    [3, "CARDS"],
  ]);
});

test("exports the selected rows, also those a filter hides, under their nearest selected row", async () => {
  const filters = [{ key: "name", operator: "is", values: ["BLOG"] }] as const;
  const table = tableOf(
    { data: tree, getSubRows, filters, selectable: true },
    { selection: ["shop", "cards", "gone"] },
  );
  expect(table.total).toBe(2);
  expect(await outline(table)).toEqual([
    [1, "SHOP"],
    [2, "CARDS"],
  ]);
});

test("asks a manual table for its rows, page by page, and writes no row twice", async () => {
  const exportRows = vi.fn(async function* () {
    yield [flat[0]!, flat[3]!];
    yield [flat[3]!, flat[1]!];
  });
  const table = tableOf(
    { data: flat.slice(0, 2), manual: true, rowCount: 3, groupBy: "team" },
    { exportRows },
  );
  expect(table.total).toBe(3);
  expect(await outline(table)).toEqual([
    ["group", "Web"],
    ["row", "C"],
    ["row", "B"],
    ["group", "Ops"],
    ["row", "A"],
  ]);
  const [request, signal] = exportRows.mock.calls[0] as unknown as [unknown, AbortSignal];
  expect(request).toMatchObject({ rows: "all", groupBy: "team", columns: ["name", "team", "due"] });
  expect(signal.aborted).toBe(false);
});

test("writes a nested row of a manual table once, also when it is returned on its own", async () => {
  const [shop] = tree;
  const [cart] = shop!.parts!;
  const table = tableOf(
    { manual: true, getSubRows },
    { exportRows: () => Promise.resolve([shop!, cart!, cart!.parts![0]!]) },
  );
  expect(await outline(table)).toEqual([
    [1, "SHOP"],
    [2, "CART"],
    [3, "CARDS"],
    [2, "API"],
  ]);
});

test("writes only the selected nested rows of a manual table", async () => {
  const [shop] = tree;
  const [cart] = shop!.parts!;
  const table = tableOf(
    { manual: true, getSubRows, selectable: true },
    {
      selection: ["shop", "cards"],
      exportRows: () => Promise.resolve([shop!, cart!.parts![0]!]),
    },
  );
  expect(await outline(table)).toEqual([
    [1, "SHOP"],
    [2, "CARDS"],
  ]);
});

test("names a group by a field that has no column", async () => {
  const table = tableOf({ data: flat, columns: [columns[0]!], groupBy: "team" });
  expect((await outline(table)).filter(([kind]) => kind === "group")).toEqual([
    ["group", "Web"],
    ["group", "Ops"],
    ["group", "None"],
  ]);
});

test("takes the rows of a manual table all at once and splits them into pages", async () => {
  const many = Array.from({ length: 2500 }, (_, at) => task(`t${at}`, null));
  const table = tableOf(
    { manual: true },
    { exportRows: () => Promise.resolve(many), selection: ["t1"] },
  );
  expect(table.total).toBe(1);
  expect((await pagesOf(table)).map(({ length }) => length)).toEqual([1000, 1000, 500]);
  const failing = tableOf({ manual: true }, { exportRows: () => Promise.reject(new Error("no")) });
  await expect(pagesOf(failing)).rejects.toThrow("no");
});

test("asks for every row when every row of a manual table is selected", () => {
  const shown = { columns, sort: null, filters: undefined, groupBy: null, ids: ["a"] };
  const asked = { format: "xlsx", rows: "selected", name: "Tasks" } as const;
  expect(dataTableRequest(asked, { ...shown, isEveryRow: true })).toMatchObject({
    rows: "all",
    selection: [],
  });
  expect(dataTableRequest(asked, { ...shown, isEveryRow: false })).toMatchObject({
    rows: "selected",
    selection: ["a"],
  });
});

import { expect, test } from "vitest";
import type { GridFilter } from "../../filter.ts";
import {
  countRecords,
  idsGone,
  movedColumns,
  recordLoad,
  recordPage,
  recordView,
  rowNames,
  selectionAfter,
  type RecordLoad,
  type RecordRun,
} from "./index.ts";

const columns = [
  { key: "name", header: "Name" },
  { key: "total", header: "Total" },
  { key: "note", header: "Note" },
];

test("counts the rows that pass the filters, with the value a column gives", () => {
  const big: GridFilter = { key: "size", operator: "at-least", values: ["10"] };
  const rows = [{ total: 5 }, { total: 20 }];
  const size = { key: "size", header: "Size", value: ({ total }: { total: number }) => total };
  expect(countRecords(rows, [size], [])).toBe(2);
  expect(countRecords(rows, [size], [big])).toBe(1);
});

test("a page that no longer exists becomes the last one", () => {
  const view = { ...recordView([]), page: 4, pageSize: 10 };
  expect(recordPage(view, 50)).toBe(4);
  expect(recordPage(view, 21)).toBe(3);
  expect(recordPage(view, 0)).toBe(1);
  expect(recordPage(view, null)).toBe(1);
});

test("moving a column there and back leaves no order", () => {
  expect(movedColumns(columns, [], ["total", "name", "note"])).toEqual(["total", "name", "note"]);
  expect(movedColumns(columns, ["total", "name", "note"], ["name", "total", "note"])).toEqual([]);
});

test("a hidden column keeps its place when others move around it", () => {
  expect(movedColumns(columns, [], ["note", "name"])).toEqual(["note", "total", "name"]);
  expect(movedColumns(columns, ["note", "total", "name"], ["name", "note"])).toEqual([]);
});

const settled: RecordLoad = {
  hasRows: true,
  loading: false,
  failed: false,
  outdated: false,
  empty: null,
};

test.each<[string, Partial<RecordLoad>, string, boolean]>([
  ["rows", {}, "done", false],
  ["a first load", { hasRows: false, loading: true }, "done", false],
  ["a load over rows", { loading: true }, "running", false],
  ["a failure without rows", { hasRows: false, failed: true }, "failed", true],
  ["a failure over rows", { failed: true, outdated: true }, "failed", false],
  ["rows that are old", { outdated: true }, "failed", false],
  ["no match", { empty: "no-match" }, "done", true],
  [
    "no match while it loads again",
    { hasRows: false, loading: true, outdated: true, empty: "no-match" },
    "done",
    true,
  ],
])("%s", (_, given, status, empty) => {
  expect(recordLoad({ ...settled, ...given })).toMatchObject({ status, empty });
});

const run: RecordRun = {
  action: "archive",
  status: "done",
  total: 4,
  done: 4,
  failures: [],
  notChanged: 0,
};
const ids = ["a", "b", "c", "d"];
const failures = [
  { id: "b", message: "Locked" },
  { id: "b", message: "" },
];

test("after a run only what is left to do stays selected", () => {
  expect(selectionAfter(run, ids)).toEqual([]);
  expect(selectionAfter({ ...run, status: "failed", failures }, ids)).toEqual(["b"]);
  expect(selectionAfter({ ...run, status: "failed" }, ids)).toBe(ids);
  const stopped: RecordRun = { ...run, status: "canceled", done: 2, failures };
  expect(selectionAfter(stopped, ids)).toEqual(["b", "c", "d"]);
  expect(selectionAfter({ ...stopped, total: 900, done: 0 }, ids)).toBe(ids);
});

const nameOf = ({ name }: { name: string }) => name.toLowerCase();

test("knows the rows that left, and names rows by their first column", () => {
  const rows = [{ name: "Ada" }, { name: "Grace" }];
  expect(idsGone(new Set(["ada", "grace"]), new Set(["grace", "alan"]))).toEqual(["ada"]);
  expect(rowNames(rows, columns, nameOf, ["grace", "gone"])).toEqual([["grace", "Grace"]]);
  expect(rowNames(rows, [], nameOf, ["grace"])).toEqual([]);
});

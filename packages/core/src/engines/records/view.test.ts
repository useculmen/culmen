import { expect, test } from "vitest";
import { matchesFilters, type GridFilter } from "../../filter.ts";
import {
  changeRecordView,
  isRecordViewChanged,
  recordEmpty,
  recordFilters,
  recordView,
  recordViewText,
  resetRecordView,
  saveRecordView,
  type RecordView,
  type SavedRecordView,
} from "./index.ts";

const open: GridFilter = { key: "status", operator: "is", values: ["To pack", "Packed"] };
const due: GridFilter = {
  key: "shipBy",
  operator: "between",
  values: ["2026-01-01", "2026-02-01"],
};
const unfilled: GridFilter = { key: "packer", operator: "is", values: [] };

const views: SavedRecordView[] = [
  { id: "all", label: "All orders", sorts: [{ key: "id", direction: "descending" }] },
  { id: "late", label: "Late", filters: [open, due], hiddenColumns: ["note", "total"] },
];

const late = recordView(views, "late");

const isChanged = (patch: Partial<RecordView>) => isRecordViewChanged({ ...late, ...patch }, views);

test("a view starts from the saved one, then the base, then nothing", () => {
  expect(recordView([])).toEqual({
    view: null,
    query: "",
    filters: [],
    sorts: [],
    groupBy: null,
    hiddenColumns: [],
    columnOrder: [],
    columnWidths: {},
    page: 1,
    pageSize: 10,
  });
  expect(recordView(views)).toMatchObject({ view: "all", sorts: views[0]!.sorts });
  expect(recordView(views, "gone")).toEqual(recordView(views));
  expect(recordView(views, null).view).toBeNull();
  const ungrouped: SavedRecordView = { id: "flat", label: "Flat", groupBy: null };
  const base = { groupBy: "status", pageSize: 25 };
  expect(recordView(views, "late", base)).toMatchObject({ ...base, filters: [open, due] });
  expect(recordView([ungrouped], "flat", base)).toMatchObject({ groupBy: null, pageSize: 25 });
});

test.each<Partial<RecordView>>([
  { query: "ada" },
  { filters: [open] },
  { sorts: [{ key: "total", direction: "ascending" }] },
  { groupBy: "status" },
  { pageSize: 50 },
  { pageSize: 50, page: 4 },
])("%j goes to page 1", (patch) => {
  expect(changeRecordView({ ...late, page: 3 }, patch).page).toBe(1);
});

test.each<Partial<RecordView>>([
  { hiddenColumns: [] },
  { columnOrder: ["total"] },
  { columnWidths: { note: 12 } },
  { filters: [due, open] },
  { filters: [open, due, unfilled] },
  { query: " " },
])("%j stays on the page, because the rows are the same", (patch) => {
  expect(changeRecordView({ ...late, page: 3 }, patch)).toEqual({ ...late, page: 3, ...patch });
});

test("a change to equal values gives the same view", () => {
  expect(changeRecordView(late, { filters: structuredClone(late.filters), page: 1 })).toBe(late);
});

test("a view is changed by what a saved view holds, not by a query, a page or an order without meaning", () => {
  expect(isChanged({})).toBe(false);
  expect(isChanged({ query: "ada", page: 3 })).toBe(false);
  expect(isChanged({ filters: [due, { ...open, values: ["Packed", "To pack"] }] })).toBe(false);
  expect(isChanged({ filters: [open, due, unfilled] })).toBe(false);
  expect(isChanged({ hiddenColumns: ["total", "note"] })).toBe(false);
  expect(isChanged({ filters: [open, { ...due, values: due.values.toReversed() }] })).toBe(true);
  expect(isChanged({ filters: [open] })).toBe(true);
  expect(isChanged({ groupBy: "status" })).toBe(true);
  expect(isChanged({ columnWidths: { note: 12 } })).toBe(true);
  expect(isChanged({ columnOrder: ["note", "id"] })).toBe(true);
  expect(isChanged({ pageSize: 50 })).toBe(true);
  const sorted = [
    { key: "a", direction: "ascending" },
    { key: "b", direction: "ascending" },
  ] as const;
  const byTwo = [{ id: "two", label: "Two", sorts: sorted }];
  const reversed = { ...recordView(byTwo), sorts: sorted.toReversed() };
  expect(isRecordViewChanged(reversed, byTwo)).toBe(true);
});

test("a view that takes something from the base is not changed by it", () => {
  const base = { pageSize: 25 };
  expect(isRecordViewChanged(recordView(views, "late", base), views, base)).toBe(false);
});

test("saving keeps the arrangement in its view, without the query and the page", () => {
  const view = { ...late, query: "ada", page: 3, groupBy: "status", filters: [open, unfilled] };
  const saved = saveRecordView(views, view);
  expect(saved[0]).toBe(views[0]);
  expect(saved[1]).toEqual({
    id: "late",
    label: "Late",
    filters: [open],
    sorts: [],
    groupBy: "status",
    hiddenColumns: ["note", "total"],
    columnOrder: [],
    columnWidths: {},
    pageSize: 10,
  });
  expect(isRecordViewChanged(view, saved)).toBe(false);
  expect(saveRecordView(views, { ...view, view: null })).toEqual(views);
});

test("a search asks for rows where any of the fields has the text", () => {
  const found = recordFilters({ query: " Ada ", filters: [open, unfilled] }, ["id", "customer"]);
  const matches = (status: string, customer: string) =>
    matchesFilters((key) => ({ id: "SO-1", status, customer })[key], found);
  expect(found).toHaveLength(2);
  expect(matches("Packed", "ada lovelace")).toBe(true);
  expect(matches("Packed", "Grace")).toBe(false);
  expect(matches("Shipped", "Ada")).toBe(false);
  const { filters } = late;
  expect(recordFilters({ query: " ", filters }, ["id"])).toBe(filters);
  expect(recordFilters({ query: "ada", filters }, [])).toBe(filters);
});

test("no rows means nothing yet only without a query and without a filter", () => {
  const all = recordView(views);
  expect(recordEmpty(all, null)).toBeNull();
  expect(recordEmpty({ ...all, query: "ada" }, 3)).toBeNull();
  expect(recordEmpty(all, 0)).toBe("nothing-yet");
  expect(recordEmpty({ ...all, query: " ", filters: [unfilled] }, 0)).toBe("nothing-yet");
  expect(recordEmpty({ ...all, query: "ada" }, 0)).toBe("no-match");
  expect(recordEmpty({ ...all, filters: [open] }, 0)).toBe("no-match");
  expect(recordEmpty(late, 0)).toBe("no-match");
  expect(recordEmpty({ ...late, filters: [] }, 0)).toBe("nothing-yet");
});

test("a reset puts the arrangement back and keeps the query", () => {
  const view = { ...late, query: "ada", groupBy: "status", filters: [], page: 3 };
  expect(resetRecordView(view, views)).toEqual({ ...late, query: "ada" });
});

test("the text of a view is its name, or what it shows, with the query", () => {
  const text = recordViewText([{ key: "status", header: "Status" }], { views });
  expect(text(late)).toBe("Late");
  expect(text({ ...late, query: "ada " })).toBe("Late. Search: ada");
  expect(text({ ...late, filters: [], groupBy: "status" })).toBe("Grouped by Status");
  expect(text({ ...recordView(views, "all"), filters: [open, due] })).not.toBe("Late");
  expect(text({ ...late, view: "all" })).toBe("Late");
  expect(recordViewText([])(recordView([]))).toBe("All rows");
});

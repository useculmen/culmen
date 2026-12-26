import { expect, test } from "vitest";
import type { GridFilter } from "../../filter.ts";
import { readUrlParam, withUrlParam } from "../../url-state.ts";
import {
  changeRecordView,
  recordView,
  saveRecordView,
  urlRecordView,
  type RecordView,
  type SavedRecordView,
} from "./index.ts";

const open: GridFilter = { key: "status", operator: "is", values: ["To pack", "a*b;c:d,e%"] };

const views: SavedRecordView[] = [
  { id: "all", label: "All" },
  { id: "late", label: "Late", filters: [open], sorts: [{ key: "due", direction: "ascending" }] },
  { id: "my *own*", label: "Mine", groupBy: "team" },
];

const codec = urlRecordView(views);
const first = recordView(views);
const late = recordView(views, "late");

const roundTrip = (view: RecordView) => {
  const search = withUrlParam("page=orders", "list", codec, view);
  return readUrlParam(
    { read: () => search, write: () => {}, subscribe: () => () => {} },
    "list",
    codec,
  );
};

test("the address holds nothing for the first view, and only the name of another", () => {
  expect(codec.serialize(first)).toBeNull();
  expect(codec.serialize(late)).toBe("late");
  expect(codec.parse(null)).toEqual(first);
  expect(codec.parse("late")).toEqual(late);
});

test("the address holds only what differs from the saved view", () => {
  const view = changeRecordView(late, {
    query: "ada",
    sorts: [{ key: "total", direction: "descending" }],
  });
  expect(codec.serialize({ ...view, page: 2 })).toBe("late*qada*s-total*p2");
});

test.each<Partial<RecordView>>([
  { query: "**a*q&b=100% ü**" },
  { query: "%41" },
  { filters: [open, { key: "note", operator: "empty", values: [] }] },
  {
    sorts: [
      { key: "a,b", direction: "descending" },
      { key: "c", direction: "ascending" },
    ],
  },
  { groupBy: "a*" },
  { hiddenColumns: ["note", "a,b"], columnOrder: ["b", "a"], columnWidths: { "a:b": 12.5 } },
  { page: 7, pageSize: 50 },
  { filters: [], sorts: [], groupBy: null },
])("%j comes back from the address", (patch) => {
  for (const { id } of views) {
    const view = { ...recordView(views, id), ...patch };
    expect(roundTrip(view)).toEqual(view);
  }
});

test("a view without a saved one comes back", () => {
  const free = recordView(views, null);
  expect(roundTrip(free)).toEqual(free);
  expect(roundTrip({ ...free, groupBy: "team" })).toEqual({ ...free, groupBy: "team" });
  const alone = urlRecordView([], { pageSize: 25 });
  expect(alone.serialize(recordView([], null, { pageSize: 25 }))).toBeNull();
  expect(alone.serialize(recordView([], null))).toBe("*n10");
});

test.each([
  "gone",
  "gone*qada",
  "late*",
  "late*x1",
  "late*Q1",
  "late*p0",
  "late*p-2",
  "late*pmany",
  "late*p",
  "late*n1.5",
  "late*fstatus:like:x",
  "late*fstatus:is:Done;junk",
  "late*wname:wide",
  "late*s-",
])("%s gives the base view", (raw) => {
  expect(codec.parse(raw)).toEqual(first);
});

test("a filter that a person typed in the address is read without its escapes", () => {
  expect(codec.parse("all*fstatus:is:To pack").filters).toEqual([
    { key: "status", operator: "is", values: ["To pack"] },
  ]);
});

test("a view that is gone is kept as a change to the first one", () => {
  const view = { ...late, view: "gone", query: "ada" };
  expect(roundTrip(view)).toEqual({ ...view, view: "all" });
});

test("a function gives the views of the moment, so a link opens the view as it was saved", () => {
  let saved = views;
  const live = urlRecordView(() => saved);
  const grouped = { ...late, groupBy: "team" };
  expect(live.serialize(grouped)).toBe("late*gteam");
  saved = saveRecordView(views, grouped);
  expect(live.serialize(grouped)).toBe("late");
  expect(live.parse("late")).toEqual(grouped);
  saved = saved.slice(1);
  expect(live.parse(null).view).toBe("late");
  expect(live.serialize(grouped)).toBeNull();
});

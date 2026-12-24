import { expect, test } from "vitest";
import {
  changeProblems,
  changesAfter,
  changesIn,
  hunkChange,
  hunkNews,
  hunkState,
} from "./diff-changes.ts";
import type { StagedChange } from "./engines/operate/index.ts";
import { translate } from "./messages.ts";

const change = (id: string, more: Partial<StagedChange> = {}): StagedChange => ({
  id,
  target: "a.ts",
  key: "one",
  label: "First",
  before: "a",
  after: "b",
  by: { kind: "agent", id: "planner" },
  at: 0,
  status: "open",
  applied: false,
  covered: false,
  saving: false,
  ...more,
});

test("finds the changes of one file, or every change when the diff names no file", () => {
  const changes = [change("1"), change("2", { target: "b.ts" })];
  expect(changesIn(changes, "b.ts")).toEqual([changes[1]]);
  expect(changesIn(changes, undefined)).toEqual(changes);
});

test("shows the last change of a hunk that still stands, then the last one undone", () => {
  const first = change("1");
  const second = change("2", { status: "undone" });
  expect(hunkChange([first, second], "one")).toBe(first);
  expect(hunkChange([{ ...first, status: "undone" }, second], "one")).toBe(second);
  expect(hunkChange([first], "two")).toBeUndefined();
});

test("a change being saved hides its last problem", () => {
  const problem = { status: "rejected", message: "Read-only" } as const;
  expect(hunkState(change("1", { problem }))).toBe("problem");
  expect(hunkState(change("1", { problem, saving: true }))).toBe("saving");
});

test("news holds what changed since the last look, and stays until something else does", () => {
  const start = hunkNews(undefined, [change("1", { status: "kept" }), change("2")]);
  expect(start.results).toEqual([]);
  const saving = hunkNews(start, [change("1", { status: "kept" }), change("2", { saving: true })]);
  expect(saving.results).toEqual([]);
  const undone = change("1", { status: "undone" });
  const kept = change("2", { status: "kept" });
  const settled = hunkNews(saving, [undone, kept]);
  expect(settled.results).toEqual([
    ["kept", [kept]],
    ["undone", [undone]],
  ]);
  expect(hunkNews(settled, [undone, kept, change("3")]).results).toBe(settled.results);
});

test("a problem that comes back after another try is news again", () => {
  const failed = change("1", { problem: { status: "rejected", message: "Read-only" } });
  const first = hunkNews(hunkNews(undefined, [change("1")]), [failed]);
  const again = hunkNews(first, [{ ...failed, saving: true }]);
  expect(again.results).toEqual([]);
  expect(hunkNews(again, [failed]).results).toEqual([["problem", [failed]]]);
});

test("goes on to the changes below a decided one, then to the nearest above", () => {
  const waiting = ["1", "2", "3", "4"].map((id) => change(id));
  expect(changesAfter(waiting, ["3"])).toEqual(["4", "2", "1"]);
  expect(changesAfter(waiting, ["1", "2", "3", "4"])).toEqual([]);
});

test("names each change with a problem, but not while it is being saved", () => {
  const problem = { status: "rejected", message: "Read-only." } as const;
  const waiting = [change("1", { problem }), change("2", { problem, saving: true }), change("3")];
  expect(changeProblems(waiting, translate, ({ id }) => `${id} is read-only.`)).toBe(
    "First: 1 is read-only.",
  );
});

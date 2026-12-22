import { expect, test } from "vitest";
import {
  draftAt,
  dropDrafts,
  editCells,
  finishSaving,
  keepDrafts,
  noDrafts,
  startSaving,
  stopSaving,
} from "./index.ts";

const total = { rowId: "a", key: "total" };
const customer = { rowId: "a", key: "customer" };
const change = (value: unknown, cell = total) => ({ ...cell, value, before: 90, version: "0" });
const saving = (value: unknown) => startSaving(editCells(noDrafts, [change(value)]));

test("keeps the first value it replaced, and forgets a cell put back to it", () => {
  const twice = editCells(editCells(noDrafts, [change(95)]), [change(97)]);
  expect(draftAt(twice, total)).toEqual({
    value: 97,
    before: 90,
    version: "0",
    status: "unsaved",
  });
  expect(editCells(twice, [change(90)]).size).toBe(0);
  expect(dropDrafts(twice, [total]).size).toBe(0);
});

test("sends each unsaved cell once, and holds a row back while part of it saves", () => {
  const { drafts, edits } = saving(95);
  expect(edits).toEqual([{ ...total, value: 95, version: "0" }]);
  const more = editCells(drafts, [change("Zoe", customer), { ...change(1), rowId: "b" }]);
  expect(startSaving(more).edits.map(({ rowId }) => rowId)).toEqual(["b"]);
});

test("moves the rest of a row to the version its own save made", () => {
  const { drafts, edits } = saving(95);
  const more = editCells(drafts, [change("Zoe", customer)]);
  const done = finishSaving(more, edits, [{ status: "saved", version: "1" }]);
  expect(draftAt(done, total)).toBeUndefined();
  expect(startSaving(done).edits).toEqual([{ ...customer, value: "Zoe", version: "1" }]);
});

test("still saves a value typed while the one before it was saving", () => {
  const { drafts, edits } = saving(95);
  const done = finishSaving(editCells(drafts, [change(90)]), edits, [
    { status: "saved", version: "1" },
  ]);
  expect(startSaving(done).edits).toEqual([{ ...total, value: 90, version: "1" }]);
});

test("a value dropped while it saves takes later typing with it", () => {
  const { drafts, edits } = saving(95);
  const dropped = dropDrafts(editCells(drafts, [change(97)]), [total]);
  expect(finishSaving(dropped, edits, [{ status: "saved", version: "1" }]).size).toBe(0);
});

test("asks about a newer value instead of losing an edit back to the old one", () => {
  const typed = editCells(editCells(noDrafts, [change(95)]), [
    { ...total, value: 90, before: 80, version: "1" },
  ]);
  expect(startSaving(typed).edits).toEqual([{ ...total, value: 90, version: "0" }]);
});

test("sends a value put back during a save that got no answer", () => {
  const { drafts, edits } = saving(95);
  const back = editCells(drafts, [change(90)]);
  expect(startSaving(stopSaving(back, edits)).edits).toEqual([
    { ...total, value: 90, version: "0" },
  ]);
});

test("asks nothing when only the version moved, or the value is already there", () => {
  const { drafts, edits } = saving(95);
  const answer = (current: unknown) =>
    finishSaving(drafts, edits, [{ status: "conflict", current, version: "4" }]);
  expect(startSaving(answer(90)).edits).toEqual([{ ...total, value: 95, version: "4" }]);
  expect(answer(95).size).toBe(0);
});

test("ignores a late answer to a save that was given up", () => {
  const first = saving(95);
  const second = startSaving(editCells(stopSaving(first.drafts, first.edits), [change(97)]));
  const late = finishSaving(second.drafts, first.edits, [{ status: "saved", version: "1" }]);
  expect(draftAt(late, total)).toMatchObject({ status: "saving", value: 97 });
  const done = finishSaving(late, second.edits, [
    { status: "conflict", current: 95, version: "1" },
  ]);
  expect(draftAt(done, total)).toMatchObject({ status: "conflict", value: 97, current: 95 });
});

test("still sends the first value when it is put back after a save that got no answer", () => {
  const { drafts, edits } = saving(95);
  const back = editCells(stopSaving(drafts, edits), [change(90)]);
  expect(startSaving(back).edits).toEqual([{ ...total, value: 90, version: "0" }]);
});

test("resolves two conflicts of one row one after the other", () => {
  const both = startSaving(editCells(noDrafts, [change(95), change("Zoe", customer)]));
  const conflicts = finishSaving(both.drafts, both.edits, [
    { status: "conflict", current: 80, version: "1" },
    { status: "conflict", current: "Zed", version: "1" },
  ]);
  const first = startSaving(keepDrafts(conflicts, [total]));
  const saved = finishSaving(first.drafts, first.edits, [{ status: "saved", version: "2" }]);
  expect(startSaving(keepDrafts(saved, [customer])).edits).toEqual([
    { ...customer, value: "Zoe", version: "2" },
  ]);
});

test("does not count an equal date as a change", () => {
  const due = { rowId: "a", key: "due", version: "0" };
  expect(editCells(noDrafts, [{ ...due, value: new Date(0), before: new Date(0) }]).size).toBe(0);
});

test("holds a conflict until the person keeps their value or drops it", () => {
  const { drafts, edits } = saving(95);
  const conflict = finishSaving(drafts, edits, [{ status: "conflict", current: 80, version: "4" }]);
  expect(draftAt(conflict, total)).toMatchObject({ status: "conflict", value: 95, current: 80 });
  expect(startSaving(conflict).edits).toEqual([]);
  expect(startSaving(keepDrafts(conflict, [total])).edits).toEqual([
    { ...total, value: 95, version: "4" },
  ]);
  expect(dropDrafts(conflict, [total]).size).toBe(0);
});

test("keeps a rejected value with its reason until it is edited", () => {
  const { drafts, edits } = saving(-1);
  const refused = finishSaving(drafts, edits, [{ status: "rejected", message: "Too low." }]);
  expect(draftAt(refused, total)).toMatchObject({ status: "rejected", message: "Too low." });
  expect(startSaving(refused).edits).toEqual([]);
  expect(startSaving(editCells(refused, [change(1)])).edits).toHaveLength(1);
});

test("offers the edits again after a save that never got an answer", () => {
  const { drafts, edits } = saving(95);
  expect(startSaving(stopSaving(drafts, edits)).edits).toEqual(edits);
  expect(startSaving(finishSaving(drafts, edits, [])).edits).toEqual(edits);
});

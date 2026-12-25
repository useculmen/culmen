import { expect, test } from "vitest";
import { undoDeadlineMessages } from "./messages/undo-deadline.ts";
import { translateGroup } from "./translate.ts";
import {
  canUndo,
  undoItem,
  undoRefresh,
  undoSum,
  undoText,
  undoTime,
  type UndoItem,
  type UndoStatus,
} from "./undo-deadline.ts";

const now = new Date(2026, 4, 12, 15, 8).getTime();
const minute = 60_000;

const at = (left: number, status: UndoStatus = "idle") =>
  undoSum(undoItem(status, now + left), now);

const say = (sum: Parameters<typeof undoText>[0]) =>
  undoText(sum, translateGroup(undoDeadlineMessages, "en-US"), "en-US").replaceAll(/\s/g, " ");

const item = (id: string, left: number, status: UndoStatus = "idle"): UndoItem => ({
  id,
  status,
  until: now + left,
});

test("says the time left in the unit that fits, and never more than there is", () => {
  expect(say(at(172 * minute))).toBe("Until 6:00 PM");
  expect(say(at(24 * 60 * minute))).toBe("Until May 13, 3:08 PM");
  expect(say(at(28.9 * minute))).toBe("28 minutes left");
  expect(say(at(1.5 * minute))).toBe("1 minute left");
  expect(say(at(45_000))).toBe("45 seconds left");
  expect(say(at(0))).toBe("Too late to undo since 3:08 PM");
});

test("counts down without skipping or repeating a number", () => {
  const texts: string[] = [];
  let left = 3 * minute + 500;
  while (left > 0) {
    texts.push(say(at(left)));
    left -= undoRefresh(at(left))!;
  }
  expect(texts.slice(0, 5)).toEqual([
    "3 minutes left",
    "2 minutes left",
    "1 minute left",
    "60 seconds left",
    "59 seconds left",
  ]);
  expect(texts.at(-1)).toBe("1 second left");
  expect(texts).toHaveLength(63);
  expect(undoRefresh(at(0))).toBeUndefined();
});

test("offers another try after a failure until the time is over", () => {
  expect(say(at(5 * minute, "failed"))).toBe("Not undone · 5 minutes left");
  expect(canUndo(at(5 * minute, "failed"))).toBe(true);
  expect(canUndo(at(-1, "failed"))).toBe(false);
  expect(canUndo(undoSum(undoItem(undefined, undefined), now))).toBe(true);
  expect(canUndo(at(minute, "running"))).toBe(false);
  expect(undoTime(at(-1, "done"))).toBeUndefined();
});

test.each<[string, readonly UndoItem[], string, readonly string[]]>([
  [
    "all are open",
    [item("a", 9 * minute), item("b", 4 * minute)],
    "All 2 can be undone · 4 minutes left",
    ["a", "b"],
  ],
  [
    "one is too late",
    [item("a", -minute), item("b", 4 * minute), item("c", 9 * minute)],
    "2 of 3 can still be undone · 4 minutes left",
    ["b", "c"],
  ],
  [
    "one never could be undone",
    [{ id: "a", status: "impossible" }, { id: "b" }],
    "1 of 2 can still be undone",
    ["b"],
  ],
  [
    "one was undone on its own",
    [item("a", minute, "done"), item("b", 4 * minute)],
    "1 of 2 can still be undone · 4 minutes left",
    ["b"],
  ],
  ["the undo runs", [item("a", minute, "running"), item("b", minute, "running")], "Undoing", []],
  [
    "one is being undone on its own",
    [item("a", minute, "running"), item("b", 4 * minute)],
    "1 of 2 can still be undone · 4 minutes left",
    ["b"],
  ],
  [
    "some failed and can be tried again",
    [item("a", minute, "done"), item("b", 2 * minute, "failed")],
    "1 of 2 undone · 1 of 2 can still be undone · 2 minutes left",
    ["b"],
  ],
  [
    "some failed for good",
    [item("a", minute, "done"), item("b", 0, "failed")],
    "1 of 2 undone · Too late to undo since 3:08 PM",
    [],
  ],
  [
    "all failed",
    [item("a", 2 * minute, "failed"), item("b", 2 * minute, "failed")],
    "Not undone · All 2 can be undone · 2 minutes left",
    ["a", "b"],
  ],
  ["all are undone", [item("a", -1, "done"), item("b", minute, "done")], "Undone", []],
  [
    "some are undone and the rest never can be",
    [
      { id: "a", status: "done" },
      { id: "b", status: "impossible" },
    ],
    "1 of 2 undone",
    [],
  ],
  [
    "it is too late for all",
    [item("a", -9 * minute), item("b", 0)],
    "Too late to undo since 3:08 PM",
    [],
  ],
  [
    "none can be undone",
    [
      { id: "a", status: "impossible" },
      { id: "b", status: "impossible" },
    ],
    "Cannot be undone",
    [],
  ],
])("says what one press undoes when %s", (_, items, text, ids) => {
  const sum = undoSum(items, now);
  expect(say(sum)).toBe(text);
  expect(canUndo(sum) ? sum.ids : []).toEqual(ids);
});

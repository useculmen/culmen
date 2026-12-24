import { expect, test } from "vitest";
import { undoDeadlineMessages } from "./messages/undo-deadline.ts";
import { translateGroup } from "./translate.ts";
import { canUndo, undoRefresh, undoText, undoTime, type UndoStatus } from "./undo-deadline.ts";

const now = new Date(2026, 4, 12, 15, 8).getTime();
const minute = 60_000;

const at = (left: number, status: UndoStatus = "idle") => ({ status, until: now + left, now });

const say = (moment: Parameters<typeof undoText>[0]) =>
  undoText(moment, translateGroup(undoDeadlineMessages, "en-US"), "en-US").replaceAll(/\s/g, " ");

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
  expect(canUndo({ status: "idle", until: undefined, now })).toBe(true);
  expect(canUndo(at(minute, "running"))).toBe(false);
  expect(undoTime(at(-1, "done"))).toBeUndefined();
});

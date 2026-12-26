import { expect, test } from "vitest";
import { columnsMessages } from "../../messages/columns.ts";
import { translateGroup } from "../../translate.ts";
import {
  columnActions,
  columnMenuChoices,
  columnResizedText,
  columnRun,
  dropIndex,
  fitWidth,
  moveColumn,
  orderColumns,
  orderOf,
  shownWidth,
  withWidth,
  type ArrangedColumn,
} from "./index.ts";

const columns: ArrangedColumn[] = [
  { key: "id", pin: "start" },
  { key: "name" },
  { key: "role" },
  { key: "q1", bands: ["2026"] },
  { key: "q2", bands: ["2026"] },
  { key: "actions", movable: false },
];
const keys = columns.map(({ key }) => key);
const t = translateGroup(columnsMessages);

test("an order puts the listed columns first and ignores unknown keys", () => {
  expect(orderOf(columns, ["role", "gone", "name"])).toEqual([
    "role",
    "name",
    "id",
    "q1",
    "q2",
    "actions",
  ]);
  expect(orderColumns(columns)).toEqual(columns);
});

test("a column moves only among neighbors with its pin and bands", () => {
  expect(columnRun(columns, "id")).toEqual({ first: 0, last: 0 });
  expect(columnRun(columns, "role")).toEqual({ first: 1, last: 2 });
  expect(columnRun(columns, "q1")).toEqual({ first: 3, last: 4 });
  expect(columnRun(columns, "actions")).toBeUndefined();
  expect(moveColumn(columns, keys, "role", 1)).toEqual([
    "id",
    "role",
    "name",
    "q1",
    "q2",
    "actions",
  ]);
  expect(moveColumn(columns, keys, "role", 3)).toBeUndefined();
  expect(moveColumn(columns, keys, "role", 2)).toBeUndefined();
});

test("a hidden column keeps its place when others move around it", () => {
  const shown = [{ key: "a" }, { key: "c" }, { key: "d" }];
  expect(moveColumn(shown, ["a", "b", "c", "d"], "a", 2)).toEqual(["c", "b", "d", "a"]);
});

test("a width stays between the limits of its column", () => {
  expect(fitWidth({ key: "a" }, 1)).toBe(4);
  expect(fitWidth({ key: "a", width: 3 }, 1)).toBe(3);
  expect(fitWidth({ key: "a", minWidth: 6 }, 1)).toBe(6);
  expect(fitWidth({ key: "a" }, 900)).toBe(60);
  expect(fitWidth({ key: "a" }, 10.13)).toBe(10.25);
  expect(withWidth({ a: 5, b: 6 }, { key: "a" }, null)).toEqual({ b: 6 });
});

test("a column that shows wider than the widest width keeps what shows", () => {
  expect(fitWidth({ key: "a" }, 82, 80)).toBe(80);
  expect(fitWidth({ key: "a" }, 78, 80)).toBe(78);
  expect(fitWidth({ key: "a" }, 900, 20)).toBe(60);
  expect(withWidth({}, { key: "a" }, 78, 80)).toEqual({ a: 78 });
});

test("a width from elsewhere shows no narrower than its column allows", () => {
  expect(shownWidth({ key: "a", minWidth: 6 }, { a: 1 })).toBe(6);
  expect(shownWidth({ key: "a", width: 3, minWidth: 6 }, {})).toBe(6);
  expect(shownWidth({ key: "a" }, { a: 80 })).toBe(80);
  expect(shownWidth({ key: "a" }, {})).toBeUndefined();
});

test("a right-to-left page swaps the two moves", () => {
  const choices = columnActions(columns, "name", {}, { move: true, resize: false });
  expect(columnMenuChoices(choices, false)).toEqual([
    { id: "move-before", disabled: true, label: "columns.moveBefore" },
    { id: "move-after", disabled: false, label: "columns.moveAfter" },
  ]);
  expect(columnMenuChoices(choices, true)).toEqual([
    { id: "move-after", disabled: false, label: "columns.moveBefore" },
    { id: "move-before", disabled: true, label: "columns.moveAfter" },
  ]);
});

test("a resize is told as the person asked for it", () => {
  const column = { key: "a", header: "A", minWidth: 6 };
  expect(columnResizedText(column, true, 6, t)).toBe("A is as narrow as it can be");
  expect(columnResizedText(column, true, 70, t)).toBe("A is narrower");
  expect(columnResizedText(column, false, 80, t)).toBe("A is as wide as it can be");
  expect(columnResizedText(column, false, 20, t)).toBe("A is wider");
  expect(columnResizedText(column, false, null, t)).toBe("A has its first width again");
});

test("actions that would change nothing are disabled", () => {
  const can = { move: true, resize: true };
  const disabled = (key: string, widths = {}) =>
    columnActions(columns, key, widths, can)
      .filter((action) => action.disabled)
      .map(({ id }) => id);
  expect(disabled("name")).toEqual(["move-before", "reset-width"]);
  expect(disabled("role", { role: 4 })).toEqual(["move-after", "narrower"]);
  expect(disabled("role", { role: 60 })).toEqual(["move-after", "wider"]);
  expect(columnActions(columns, "actions", {}, { move: true, resize: false })).toEqual([]);
});

test("a dragged header lands where it passed the middle of another", () => {
  const middles = [50, 150, 250, 350];
  const run = { first: 0, last: 2 };
  expect(dropIndex(middles, 120, 0, run)).toBeNull();
  expect(dropIndex(middles, 160, 0, run)).toBe(1);
  expect(dropIndex(middles, 900, 0, run)).toBe(2);
  expect(dropIndex(middles, 40, 2, run)).toBe(0);
});

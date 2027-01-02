import { expect, test } from "vitest";
import { createChange } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import {
  createGrid,
  createMemoryRows,
  type GridColumn,
  type GridKey,
  type GridSettings,
} from "./index.ts";
import { groupLines } from "./lines.ts";

interface Task {
  id: string;
  title: string;
  team: string;
}

const teams = ["Web", "Data", "Ops"];

const columns: GridColumn<Task>[] = [
  { key: "title", header: "Title", editable: true },
  { key: "team", header: "Team", editable: true },
];

const open = (count: number, settings: Partial<GridSettings<Task>> = {}) => {
  const source = createMemoryRows<Task>({
    rows: Array.from({ length: count }, (_, at) => ({
      id: `t${at}`,
      title: `Task ${at}`,
      team: teams[at % 3]!,
    })),
    getRowId: ({ id }) => id,
  });
  const grid = createGrid<Task>(
    { source, columns, groupBy: "team", ...settings },
    { t: translateGroup(dataGridMessages, "en"), locale: () => "en" },
  );
  grid.measure({ size: 100, rowSize: 10 });
  grid.connect();
  const press = (name: string, held: Partial<GridKey> = {}) =>
    grid.press(
      {
        key: name,
        code: "",
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        shiftKey: false,
        isComposing: false,
        getModifierState: () => false,
        ...held,
      },
      createChange,
    );
  return { grid, press };
};

test("every line is a group or a row, in order", () => {
  const groups = [
    { key: "a", count: 2 },
    { key: "b", count: 3 },
    { key: "c", count: 0 },
    { key: "d", count: 1 },
  ];
  const lines = groupLines(groups, ["b"]);
  const drawn = Array.from(
    { length: lines.count },
    (_, at) => lines.groupAt(at)?.key ?? lines.rowAt(at),
  );
  expect(drawn).toEqual(["a", 0, 1, "b", "c", "d", 2]);
  expect([0, 1, 2].map(lines.lineOf)).toEqual([1, 2, 6]);
  expect(lines.rowsIn(1, 3)).toEqual({ start: 0, count: 2 });
  expect(lines.rowsIn(2, 6)).toEqual({ start: 1, count: 2 });
  expect(lines.rowsIn(3, 5)).toEqual({ start: 2, count: 0 });
});

test("copying and pasting pass over the header of a group", () => {
  const { grid, press } = open(6);
  press("ArrowDown");
  press("ArrowDown", { shiftKey: true });
  press("ArrowDown", { shiftKey: true });
  press("ArrowDown", { shiftKey: true });
  expect(grid.range()).toMatchObject({ top: 1, bottom: 4 });
  expect(grid.copy()).toBe("Task 0\nTask 3\nTask 1");
  press("ArrowDown");
  grid.paste("A\nB", createChange("cell-paste"));
  expect(grid.range()).toMatchObject({ top: 2, bottom: 4 });
  press("a", { ctrlKey: true });
  expect(grid.copy()).toBe(
    ["Task 0\tWeb", "A\tWeb", "B\tData", "Task 4\tData", "Task 2\tOps", "Task 5\tOps"].join("\n"),
  );
});

test("closing a group far down keeps the place and loads what comes into view", () => {
  const { grid } = open(3000);
  grid.measure({ top: 10_000 });
  const line = 1001;
  const group = grid.state().lines.groupAt(line)!;
  expect(group).toMatchObject({ key: "Data", count: 1000 });
  grid.activate({ row: line, key: "title" }, createChange("cell-edit"));
  grid.toggleGroup(group, createChange("group-press"));
  const { lines, loading, active, span } = grid.state();
  expect(lines.count).toBe(2003);
  expect(loading).toBe(false);
  expect(active.row).toBe(line);
  expect(span.start).toBeGreaterThan(900);
  grid.activate({ row: line + 2, key: "title" }, createChange("cell-edit"));
  expect(grid.copy()).toBe("Task 2");
});

test("closing the last group at the end moves back to rows that exist", () => {
  const { grid } = open(3000);
  grid.measure({ top: 30_000 });
  grid.toggleGroup(grid.state().lines.groupAt(2002)!, createChange("group-press"));
  const { span, lines, loading } = grid.state();
  expect(span.start + span.count).toBe(lines.count);
  expect(loading).toBe(false);
  grid.activate({ row: lines.count - 2, key: "title" }, createChange("cell-edit"));
  expect(grid.copy()).toBe("Task 2998");
});

test("a source that leaves out the count of an open group is reported as a failure", () => {
  const { grid } = open(0, {
    source: { query: () => ({ rows: [], total: 0, groups: [{ key: "a", count: null }] }) },
  });
  expect(grid.state().failure).not.toBeNull();
});

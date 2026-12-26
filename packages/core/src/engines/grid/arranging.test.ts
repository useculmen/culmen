import { expect, test, vi } from "vitest";
import { createChange, type ChangeDetails } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import {
  columnLayout,
  createGrid,
  createMemoryRows,
  insetProperties,
  insetValues,
  shownWidths,
  type GridColumn,
  type GridOptions,
  type GridSettings,
} from "./index.ts";

interface Task {
  id: string;
  title: string;
  points: number;
}

const columns: GridColumn<Task>[] = [
  { key: "id", header: "Id", width: 5, pin: "start" },
  { key: "title", header: "Title", editable: true },
  { key: "points", header: "Points", type: "number", width: 8, minWidth: 6, editable: true },
  { key: "q1", header: "Q1", bands: ["2026"], width: 6 },
  { key: "q2", header: "Q2", bands: ["2026"], width: 6, resizable: false },
  { key: "actions", header: "Actions", width: 4, movable: false },
];

const press = () => createChange("item-press");
const cancel = (_: unknown, details: ChangeDetails) => details.cancel();
const drag = () => createChange("drag");

const open = async (
  options: Partial<GridOptions> = {},
  settings: Partial<GridSettings<Task>> = {},
) => {
  const given = {
    source: createMemoryRows({
      rows: [{ id: "t0", title: "Task 0", points: 3 }],
      getRowId: ({ id }) => id,
    }),
    columns,
    ...settings,
  };
  const grid = createGrid<Task>(given, {
    t: translateGroup(dataGridMessages),
    locale: () => "en-US",
    ...options,
  });
  grid.measure({ size: 200, rowSize: 20 });
  grid.connect();
  await new Promise((resolve) => setTimeout(resolve));
  const keys = () => grid.state().columns.map(({ key }) => key);
  return { grid, keys, given };
};

test("a saved order and widths apply, and pins and limits still hold", async () => {
  const { grid, keys } = await open({
    defaultColumnOrder: ["points", "gone", "id"],
    defaultColumnWidths: { points: 2, title: 20 },
  });
  expect(keys()).toEqual(["id", "points", "title", "q1", "q2", "actions"]);
  const { columns: shown, columnWidths } = grid.state();
  expect(columnLayout(shown, columnWidths)).toMatchObject({
    template: "5rem 6rem 20rem 6rem 6rem 4rem",
    width: "47rem",
    pinned: "5rem",
  });
});

test("without saved widths the layout is as it was", () => {
  expect(columnLayout(columns).template).toBe("5rem minmax(10rem, 1fr) 8rem 6rem 6rem 4rem");
});

test("the insets of pinned columns can follow the widths through variables", () => {
  const pinned = [
    ...columns.slice(0, 1),
    { ...columns[2]!, pin: "start" as const },
    { ...columns[5]!, pin: "end" as const },
  ];
  expect([...insetValues(pinned)]).toEqual([
    ["id", "var(--culmen-data-grid-inset-1)"],
    ["points", "var(--culmen-data-grid-inset-2)"],
    ["actions", "var(--culmen-data-grid-inset-3)"],
  ]);
  const widths = shownWidths(
    { points: 9 },
    { kind: "resize", key: "id", widths: { points: 9, id: 7 } },
  );
  expect(insetProperties(pinned, columnLayout(pinned, widths))).toEqual({
    "--culmen-data-grid-inset-1": "0rem",
    "--culmen-data-grid-inset-2": "7rem",
    "--culmen-data-grid-inset-3": "0rem",
  });
});

test("a move saves the editor, clears the range and says so only from the menu", async () => {
  const onColumnOrderChange = vi.fn();
  const onCellsChange = vi.fn();
  const { grid, keys } = await open({ onColumnOrderChange, onCellsChange });
  grid.activate({ row: 0, key: "title" }, press());
  grid.extendTo({ row: 0, key: "points" });
  expect(grid.stepColumn("title", 1, drag())).toBe(true);
  expect(keys()).toEqual(["id", "points", "title", "q1", "q2", "actions"]);
  expect(onColumnOrderChange.mock.lastCall![0]).toEqual(keys());
  expect(grid.state()).toMatchObject({ range: null, announcement: "", active: { key: "title" } });
  grid.open();
  grid.type("Changed", false);
  expect(grid.moveColumn("title", 1, press())).toBe(true);
  expect(onCellsChange).toHaveBeenCalledOnce();
  expect(grid.state().editor).toBeNull();
  expect(grid.state().announcement).toBe("Title moved to column 2 of 6");
});

test("a move waits for a value the open editor cannot save", async () => {
  const onColumnOrderChange = vi.fn();
  const { grid } = await open({ onColumnOrderChange });
  grid.activate({ row: 0, key: "points" }, press());
  grid.open();
  grid.type("many", false);
  expect(grid.stepColumn("points", -1, press())).toBe(false);
  expect(onColumnOrderChange).not.toHaveBeenCalled();
  expect(grid.state().editor?.problem).toBe("Enter a number.");
});

test("a column stays in its run, and one that may not move stays", async () => {
  const { grid } = await open();
  for (const [key, by] of [
    ["id", 1],
    ["q1", -1],
    ["q2", 1],
    ["actions", -1],
    ["gone", 1],
  ] as const)
    expect(grid.stepColumn(key, by, press()), key).toBe(false);
  expect(grid.stepColumn("q1", 1, press())).toBe(true);
  expect(grid.state().announcement).toBe("2026, Q1 moved to column 5 of 6");
});

test("widths change in steps between their limits and go back", async () => {
  const onColumnWidthsChange = vi.fn();
  const { grid } = await open({ onColumnWidthsChange });
  const { columns: shown } = grid.state();
  expect(grid.stepColumnWidth("points", -1, press())).toBe(true);
  expect(grid.state().announcement).toBe("Points is as narrow as it can be");
  expect(grid.stepColumnWidth("points", -1, press())).toBe(false);
  grid.stepColumnWidth("points", 1, press());
  const once = grid.state().announcement;
  grid.stepColumnWidth("points", 1, press());
  expect(grid.state().announcement).not.toBe(once);
  expect(grid.state().announcement.trim()).toBe("Points is wider");
  expect(grid.stepColumnWidth("title", 1, press(), 31)).toBe(true);
  expect(onColumnWidthsChange.mock.lastCall![0]).toEqual({ points: 10, title: 33 });
  expect(grid.resizeColumn("points", null, press())).toBe(true);
  expect(grid.resizeColumn("points", null, press())).toBe(false);
  expect(grid.resizeColumn("q2", 9, press())).toBe(false);
  expect(grid.state().columnWidths).toEqual({ title: 33 });
  expect(grid.state().columns).toBe(shown);
});

test("a refused or controlled change leaves the grid as it was", async () => {
  const refused = await open({ onColumnOrderChange: cancel, onColumnWidthsChange: cancel });
  expect(refused.grid.stepColumn("title", 1, press())).toBe(false);
  expect(refused.grid.resizeColumn("title", 20, press())).toBe(false);
  expect(refused.grid.state()).toMatchObject({ columnOrder: [], columnWidths: {} });
  expect(refused.grid.state().announcement).toBe("");

  const { grid, given, keys } = await open({}, { columnOrder: [], columnWidths: {} });
  grid.stepColumn("title", 1, press());
  grid.resizeColumn("title", 20, press());
  expect(grid.state()).toMatchObject({ columnOrder: [], columnWidths: {} });
  const { columns: shown } = grid.state();
  grid.update({ ...given, columnOrder: [], columnWidths: { title: 20 } });
  expect(grid.state().columns).toBe(shown);
  expect(grid.state().columnWidths).toEqual({ title: 20 });
  grid.update({ ...given, columnOrder: ["points"], columnWidths: {} });
  expect(keys().slice(0, 3)).toEqual(["id", "points", "title"]);
});

test("the menu names the sides as the reader sees them", async () => {
  const { grid } = await open();
  const labels = (rtl: boolean) =>
    grid
      .columnMenu("title", { move: true, resize: false }, rtl)
      .choices.map(({ id, label, disabled }) => [id, label, disabled]);
  expect(labels(false)).toEqual([
    ["move-before", "columns.moveBefore", true],
    ["move-after", "columns.moveAfter", false],
  ]);
  expect(labels(true)).toEqual([
    ["move-after", "columns.moveBefore", false],
    ["move-before", "columns.moveAfter", true],
  ]);
});

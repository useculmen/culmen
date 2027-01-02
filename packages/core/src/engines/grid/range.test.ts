import { expect, test, vi } from "vitest";
import { createChange } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import {
  cellValue,
  createGrid,
  createMemoryRows,
  draftAt,
  rowAt,
  type GridColumn,
  type GridKey,
  type GridOptions,
  type RowSource,
} from "./index.ts";

interface Task {
  id: string;
  title: string;
  points: number | null;
  status: string;
}

const columns: GridColumn<Task>[] = [
  { key: "title", header: "Title", sortable: true, editable: true },
  { key: "points", header: "Points", type: "number", editable: true },
  {
    key: "status",
    header: "Status",
    options: [
      { value: "todo", label: "To do" },
      { value: "done", label: "Done" },
    ],
    editable: true,
  },
  { key: "id", header: "Id" },
];

const memory = (count = 1000) =>
  createMemoryRows<Task>({
    rows: Array.from({ length: count }, (_, at) => ({
      id: `t${at}`,
      title: `Task ${at}`,
      points: at + 0.5,
      status: at % 2 === 0 ? "todo" : "done",
    })),
    getRowId: ({ id }) => id,
    validate: ({ value }) => (value === "refused" ? "No." : undefined),
  });

const open = (
  source: RowSource<Task> = memory(),
  { locale = "en", ...options }: Partial<Omit<GridOptions, "locale">> & { locale?: string } = {},
) => {
  const grid = createGrid<Task>(
    { source, columns },
    { t: translateGroup(dataGridMessages, "en"), ...options, locale: () => locale },
  );
  grid.measure({ size: 100, rowSize: 10 });
  grid.connect();
  const shown = (row: number, key: string) => {
    const found = rowAt(grid.state().blocks, row)!;
    const draft = draftAt(grid.state().drafts, { rowId: found.id, key });
    return draft
      ? draft.value
      : cellValue(
          columns.find((entry) => entry.key === key)!,
          found.data,
        );
  };
  return {
    grid,
    shown,
    press: (name: string, held: Partial<GridKey> = {}) =>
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
      ),
    paste: (text: string) => grid.paste(text, createChange("cell-paste")),
  };
};

const shift = { shiftKey: true };
const ctrl = { ctrlKey: true };
const settled = () => new Promise((resolve) => setTimeout(resolve));

test("shift and an arrow grow and shrink a range from the active cell", () => {
  const { grid, press } = open();
  press("ArrowDown");
  press("ArrowDown", shift);
  press("ArrowRight", shift);
  expect(grid.range()).toEqual({ top: 1, bottom: 2, left: 0, right: 1 });
  expect(grid.state().active).toEqual({ row: 1, key: "title" });
  expect(grid.state().announcement).toBe("Selected Title, row 3, to Points, row 4");
  press("ArrowUp", shift);
  press("ArrowUp", shift);
  expect(grid.range()).toEqual({ top: 0, bottom: 1, left: 0, right: 1 });
  press("ArrowDown", { ...shift, ...ctrl });
  expect(grid.range()).toEqual({ top: 1, bottom: 999, left: 0, right: 1 });
  press("ArrowDown");
  expect(grid.range()).toBeNull();
});

test("a row, a column and the whole grid can be selected without moving", () => {
  const { grid, press } = open();
  press("ArrowRight");
  press(" ", shift);
  expect(grid.range()).toEqual({ top: 0, bottom: 0, left: 0, right: 3 });
  press("Escape");
  expect(grid.range()).toBeNull();
  press(" ", ctrl);
  expect(grid.range()).toEqual({ top: 0, bottom: 999, left: 1, right: 1 });
  press("a", ctrl);
  expect(grid.range()).toEqual({ top: 0, bottom: 999, left: 0, right: 3 });
  expect(grid.state().active).toEqual({ row: 0, key: "points" });
});

test("a range ends when its rows are no longer the same", () => {
  const { grid, press } = open();
  press("ArrowDown", shift);
  grid.toggleSort("title", createChange("sort-press"));
  expect(grid.range()).toBeNull();
});

const rowFor = (id: string) => ({
  id,
  version: "0",
  data: { id, title: id, points: 1, status: "todo" } as Task,
});

const changing = () => {
  let list = Array.from({ length: 4 }, (_, at) => `t${at}`);
  let tell: ((ids: readonly string[]) => void) | undefined;
  const written: string[] = [];
  const opened = open({
    query: () => ({ rows: list.map(rowFor), total: list.length }),
    commit: async (edits) => {
      written.push(...edits.map(({ rowId }) => rowId));
      return edits.map(() => ({ status: "saved" as const, version: "1" }));
    },
    subscribe: (listener) => {
      tell = listener;
      return () => {};
    },
  });
  const show = (...ids: string[]) => {
    list = ids;
    tell!([]);
  };
  return { ...opened, show, written };
};

test("a range follows its rows, and ends when a row comes between them", () => {
  const { grid, press, show } = changing();
  press("ArrowDown");
  press("ArrowDown", shift);
  show("new", "t0", "t1", "t2", "t3");
  expect(grid.range()).toMatchObject({ top: 2, bottom: 3 });
  expect(grid.state().active.row).toBe(2);
  show("t1", "t2", "t3");
  expect(grid.range()).toMatchObject({ top: 0, bottom: 1 });
  show("t1", "new", "t2", "t3");
  expect(grid.range()).toBeNull();
});

test("nothing is written in the next row when someone removes the row a person is on", async () => {
  const { grid, press, paste, show, written } = changing();
  press("ArrowDown");
  show("t0", "t2", "t3");
  expect(grid.state().notice).toBe("");
  expect(press("x")).toBe("done");
  press("Delete");
  paste("x");
  expect(grid.cut()).toBeUndefined();
  expect(grid.state().editor).toBeNull();
  expect(grid.state().notice).toMatch(/^The row you were on is no longer here/);
  await settled();
  expect(written).toEqual([]);
  press("ArrowDown");
  expect(grid.state().notice).toBe("");
  press("Delete");
  await settled();
  expect(written).toEqual(["t3"]);
});

test("a row that is only scrolled out of view does not count as removed", async () => {
  const { grid, press } = open(memory(5000));
  for (let top = 0; top <= 40_000; top += 5000) grid.measure({ top });
  await settled();
  press("x");
  press("Delete");
  expect(grid.state().notice).toBe("");
});

test("copied cells paste back as the same values", () => {
  for (const locale of ["en", "de", "fr", "hi"]) {
    const { grid, press, paste, shown } = open(memory(20), { locale });
    press("ArrowDown", shift);
    press("ArrowRight", shift);
    press("ArrowRight", shift);
    const text = grid.copy() as string;
    if (locale === "de") expect(text).toBe("Task 0\t0,5\tTo do\nTask 1\t1,5\tDone");
    press("End", ctrl);
    press("PageUp");
    press("Home");
    const { row } = grid.state().active;
    paste(text);
    expect([shown(row, "title"), shown(row, "points"), shown(row + 1, "status")]).toEqual([
      "Task 0",
      0.5,
      "done",
    ]);
    expect(grid.range()).toEqual({ top: row, bottom: row + 1, left: 0, right: 2 });
  }
});

test("rows that are not loaded are read before they are copied", async () => {
  const source = memory();
  const { grid, press } = open(source);
  press("ArrowDown", shift);
  press(" ", ctrl);
  const text = await grid.copy();
  expect(text!.split("\n")).toHaveLength(1000);
  expect(text!.endsWith("Task 999")).toBe(true);
});

const pastedNumber = (locale: string, text: string) => {
  const { press, paste, shown } = open(memory(), { locale });
  press("ArrowRight");
  paste(text);
  return shown(0, "points");
};

test("numbers written with separators are read in the person's language", () => {
  expect(pastedNumber("en", "1,234.5")).toBe(1234.5);
  expect(pastedNumber("de", "1.234,5")).toBe(1234.5);
  expect(pastedNumber("fr", "1 234,5")).toBe(1234.5);
  expect(pastedNumber("en", "\u22123")).toBe(-3);
  expect(pastedNumber("he", "\u200e-5")).toBe(-5);
  expect(pastedNumber("fa", "\u200e\u22125")).toBe(-5);
  expect(pastedNumber("en", "1,2,3")).toBe(0.5);
});

test("one copied cell fills the range, and what does not fit is counted", () => {
  const onCellsChange = vi.fn();
  const { grid, press, paste, shown } = open(memory(3), { onCellsChange });
  press("ArrowDown", shift);
  paste("Same");
  expect([shown(0, "title"), shown(1, "title"), shown(2, "title")]).toEqual([
    "Same",
    "Same",
    "Task 2",
  ]);
  expect(onCellsChange).toHaveBeenCalledTimes(1);
  press("End", ctrl);
  press("ArrowLeft");
  paste("done\tX\nnever\tY");
  expect(shown(2, "status")).toBe("done");
  expect(grid.state().notice).toMatch(/: 3$/);
});

test("undo puts a paste back in one step and redo repeats it", async () => {
  const { press, paste, shown } = open();
  paste("A\t1\nB\t2");
  await settled();
  press("z", ctrl);
  expect([shown(0, "title"), shown(1, "points")]).toEqual(["Task 0", 1.5]);
  await settled();
  press("z", { ...ctrl, ...shift });
  await settled();
  expect([shown(0, "title"), shown(1, "points")]).toEqual(["A", 2]);
});

test("undo works on a keyboard with other letters", async () => {
  const { press, paste, shown } = open();
  paste("A");
  await settled();
  press("\u044f", { ...ctrl, code: "KeyZ" });
  expect(shown(0, "title")).toBe("Task 0");
});

test("undo leaves a cell alone that someone else changed since", async () => {
  const source = memory();
  const { press, paste, shown } = open(source);
  paste("A\nB");
  await settled();
  const [row] = await source.get(["t0"], new AbortController().signal);
  await source.commit([{ rowId: "t0", key: "title", value: "Theirs", version: row!.version }]);
  press("z", ctrl);
  await settled();
  expect([shown(0, "title"), shown(1, "title")]).toEqual(["Theirs", "Task 1"]);
});

const leftAlone = "Cells left as they are, because they changed in the meantime: 1";

test("undo says so when a save it did not hear back from had landed", async () => {
  const source = memory();
  let losesAnswer = true;
  const { grid, shown, paste, press } = open({
    ...source,
    commit: async (edits) => {
      const results = await source.commit(edits);
      if (!losesAnswer) return results;
      losesAnswer = false;
      throw new Error("offline");
    },
  });
  paste("New");
  await vi.waitFor(() =>
    expect(draftAt(grid.state().drafts, { rowId: "t0", key: "title" })?.status).toBe("unsaved"),
  );
  press("z", ctrl);
  await vi.waitFor(() => expect(grid.state().notice).toBe(leftAlone));
  expect(grid.state().announcement).toBe(leftAlone);
  await vi.waitFor(() => expect(shown(0, "title")).toBe("New"));
});

test("undo says so when it meets a newer row that the source cannot read by id", async () => {
  const { get: _, subscribe: __, ...source } = memory();
  const { grid, paste, press } = open(source);
  await source.commit([
    { rowId: "t0", key: "title", value: "", version: rowAt(grid.state().blocks, 0)!.version },
  ]);
  paste("Mine");
  press("z", ctrl);
  await vi.waitFor(() => expect(grid.state().notice).toBe(leftAlone));
});

test("undo reaches rows that are no longer loaded", async () => {
  const source = memory(5000);
  const { grid, press, paste } = open(source);
  paste("A");
  await settled();
  grid.measure({ top: 49_000 });
  await settled();
  expect(rowAt(grid.state().blocks, 0)).toBeUndefined();
  press("z", ctrl);
  await settled();
  await settled();
  const [row] = await source.get(["t0"], new AbortController().signal);
  expect(row!.data.title).toBe("Task 0");
  expect(grid.state().drafts.size).toBe(0);
});

test("a refused paste changes nothing and is not undone later", () => {
  const { press, paste, shown, grid } = open(memory(), {
    onCellsChange: (_changes, details) => details.cancel(),
  });
  paste("A\nB");
  expect(shown(0, "title")).toBe("Task 0");
  press("z", ctrl);
  expect(grid.state().notice).toBe("There is nothing to undo.");
});

test("deleting a range clears every editable cell in it", () => {
  const { grid, press, shown } = open();
  press("ArrowDown", shift);
  press(" ", shift);
  press("Delete");
  expect([shown(1, "title"), shown(1, "points"), shown(1, "status"), shown(1, "id")]).toEqual([
    "",
    null,
    null,
    "t1",
  ]);
  expect(grid.state().notice).toMatch(/: 2$/);
});

test("too large a change is refused instead of blocking the page", () => {
  const { grid, press } = open(memory(60_000));
  press(" ", ctrl);
  press("Delete");
  expect(grid.state().notice).toBe("Select fewer cells. The most at a time is 50,000.");
  expect(grid.state().drafts.size).toBe(0);
});

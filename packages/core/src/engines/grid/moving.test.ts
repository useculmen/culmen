import { expect, test, vi } from "vitest";
import { createChange } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import { createStagedChanges } from "../operate/index.ts";
import {
  createGrid,
  createMemoryRows,
  rowAt,
  writeToRows,
  type CellEdit,
  type GridColumn,
  type GridKey,
  type GridPage,
  type GridQuery,
  type GridSettings,
  type RowSource,
} from "./index.ts";

interface Task {
  id: string;
  title: string;
  points: number;
  team: string;
}

const columns: GridColumn<Task>[] = [
  { key: "title", header: "Title", editable: true },
  { key: "points", header: "Points", type: "number", editable: true, sortable: true },
  { key: "team", header: "Team", editable: true },
];

const tasks = (count: number): Task[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `t${at}`,
    title: `Task ${at}`,
    points: at * 10,
    team: at % 2 === 0 ? "Web" : "Data",
  }));

const { signal } = new AbortController();
const settled = async () => {
  for (let tick = 0; tick < 5; tick += 1) await new Promise((resolve) => setTimeout(resolve));
};

const server = (count: number) => {
  let rows = new Map(tasks(count).map((data) => [data.id, { id: data.id, version: "0", data }]));
  let listener: ((ids: readonly string[]) => void) | undefined;
  let hold: Promise<void> | undefined;
  const query = ({
    sorts,
    groupBy,
    collapsedGroups = [],
    offset,
    limit,
  }: GridQuery): GridPage<Task> => {
    const all = [...rows.values()];
    if (sorts.length > 0) all.sort((a, b) => a.data.points - b.data.points);
    if (!groupBy) return { rows: all.slice(offset, offset + limit), total: all.length };
    const groups = [...Map.groupBy(all, ({ data }) => data.team)].map(([key, found]) => ({
      key,
      count: found.length,
      found,
    }));
    const open = groups.flatMap(({ key, found }) => (collapsedGroups.includes(key) ? [] : found));
    return { rows: open.slice(offset, offset + limit), total: open.length, groups };
  };
  const source: RowSource<Task> = {
    query: async (given) => {
      const page = query(given);
      await hold;
      return page;
    },
    commit: async (edits: readonly CellEdit[]) =>
      edits.map(({ rowId, key, value }) => {
        const row = rows.get(rowId)!;
        const version = String(Number(row.version) + 1);
        rows.set(rowId, { ...row, version, data: { ...row.data, [key]: value } });
        return { status: "saved" as const, version };
      }),
    subscribe: (next) => {
      listener = next;
      return () => {};
    },
  };
  return {
    source,
    titles: () => [...rows.values()].map(({ data }) => data.title),
    title: (id: string) => rows.get(id)!.data.title,
    change: (id: string, data: Partial<Task>) => {
      const row = rows.get(id)!;
      rows.set(id, { ...row, version: `${row.version}1`, data: { ...row.data, ...data } });
      listener?.([]);
    },
    add: (data: Task) => {
      rows = new Map([[data.id, { id: data.id, version: "0", data }], ...rows]);
      listener?.([]);
    },
    remove: (id: string) => {
      rows.delete(id);
      listener?.([]);
    },
    pause: () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      hold = promise;
      return () => {
        hold = undefined;
        resolve();
      };
    },
  };
};

const open = async (source: RowSource<Task>, settings: Partial<GridSettings<Task>> = {}) => {
  const grid = createGrid<Task>(
    { source, columns, ...settings },
    { t: translateGroup(dataGridMessages, "en"), locale: () => "en" },
  );
  grid.measure({ size: 100, rowSize: 10 });
  grid.connect();
  await settled();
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
  const paste = (text: string) => grid.paste(text, createChange("cell-paste"));
  return { grid, press, paste };
};

const shift = { shiftKey: true };
const ctrl = { ctrlKey: true };
const byPoints = [{ key: "points", direction: "ascending" }] as const;

test("a cut clears the rows that were copied, wherever the person went since", async () => {
  const rows = server(300);
  const { grid, press } = await open(rows.source);
  press(" ", ctrl);
  const cells = grid.cut()!;
  press("ArrowDown");
  press("ArrowDown");
  expect((await cells.text)!.split("\n")).toHaveLength(300);
  cells.clear(createChange("cell-clear"));
  await settled();
  expect(rows.titles().every((title) => title === "")).toBe(true);
});

test("a selection ends when its rows change places, so Delete never reaches others", async () => {
  for (const settings of [{ sorts: byPoints }, { groupBy: "team" }]) {
    const rows = server(20);
    const { grid, press } = await open(rows.source, settings);
    press("ArrowDown");
    press("ArrowDown", shift);
    press("ArrowDown", shift);
    rows.change("t2", { points: 900, team: "Data" });
    await settled();
    expect(grid.range()).toBeNull();
  }
});

test("a selection stays when only its values change", async () => {
  const rows = server(20);
  const { grid, press } = await open(rows.source);
  press("ArrowDown", shift);
  rows.change("t1", { title: "Theirs" });
  await settled();
  expect(grid.copy()).toBe("Task 0\nTheirs");
});

test("a paste over rows that move while they load changes nothing or the right rows", async () => {
  const rows = server(300);
  const { grid, paste } = await open(rows.source);
  const go = rows.pause();
  paste(Array.from({ length: 300 }, (_, at) => `New ${at}`).join("\n"));
  rows.add({ id: "x", title: "Added", points: -1, team: "Web" });
  go();
  await settled();
  expect(rows.titles().slice(0, 3)).toEqual(["Added", "Task 0", "Task 1"]);
  expect(grid.state().notice).toMatch(/no cell was changed/);
});

test("a copy after an edit that kept its place never repeats or misses a row", async () => {
  const rows = server(300);
  const get = (ids: readonly string[]) =>
    Promise.resolve(
      rows.source.query({ filters: [], sorts: [], offset: 0, limit: 300 }, signal),
    ).then((page) => page.rows.filter(({ id }) => ids.includes(id)));
  const { grid, press, paste } = await open({ ...rows.source, get }, { sorts: byPoints });
  press("ArrowRight");
  paste("100000");
  await settled();
  press("ArrowLeft");
  press(" ", ctrl);
  expect(await grid.copy()).toBeUndefined();
  expect(grid.state().notice).toMatch(/nothing was copied/);
  await settled();
  press(" ", ctrl);
  const titles = (await grid.copy())!.split("\n");
  expect(new Set(titles).size).toBe(300);
});

test("a grid with every group closed still follows the source", async () => {
  const rows = server(4);
  const { grid } = await open(rows.source, { groupBy: "team", collapsedGroups: ["Web", "Data"] });
  rows.remove("t0");
  await settled();
  expect(grid.state().lines.groupAt(1)).toMatchObject({ key: "Web", count: 1 });
  rows.change("t1", { team: "Ops" });
  await settled();
  expect(grid.state().lines.count).toBe(4);
});

test("a group stays the active line when rows arrive above it", async () => {
  const rows = server(6);
  const { grid } = await open(rows.source, { groupBy: "team" });
  grid.activate({ row: 4, key: "title" }, createChange("cell-edit"));
  rows.add({ id: "x", title: "Added", points: 0, team: "Web" });
  await settled();
  expect(grid.state().lines.groupAt(grid.state().active.row)).toMatchObject({ key: "Data" });
});

test("closing a group from outside keeps the active record and puts away its editor", async () => {
  const rows = server(20);
  const { grid, press } = await open(rows.source, { groupBy: "team" });
  grid.activate({ row: 13, key: "points" }, createChange("cell-edit"));
  const { source } = rows;
  grid.update({ source, columns, groupBy: "team", collapsedGroups: ["Web"] });
  await settled();
  expect(grid.copy()).toBe("30");
  press("F2");
  grid.type("many", false);
  grid.update({ source, columns, groupBy: "team", collapsedGroups: ["Web", "Data"] });
  await settled();
  expect(grid.state().editor).toBeNull();
  expect(grid.state().announcement).toMatch(/many was not saved/);
});

test("undo returns the last edit even when an agent suggests a value there", async () => {
  const rows = createMemoryRows({ rows: tasks(5), getRowId: ({ id }) => id });
  const staged = createStagedChanges({ write: writeToRows(rows) });
  const { press, paste } = await open(rows, { staged });
  paste("First");
  press("ArrowDown");
  paste("Second");
  await settled();
  const by = { kind: "agent", id: "a" } as const;
  staged.stage([
    { target: "t1", key: "title", label: "Title", before: "Second", after: "Agent", by },
  ]);
  press("z", ctrl);
  await settled();
  const saved = await rows.get(["t0", "t1"], signal);
  expect(saved.map(({ data }) => data.title)).toEqual(["First", "Task 1"]);
});

test("a kept change never falls back to the old value on its way", async () => {
  const rows = server(5);
  const staged = createStagedChanges({ write: writeToRows(rows.source) });
  const { grid } = await open(rows.source, { staged });
  const by = { kind: "agent", id: "a" } as const;
  staged.stage([
    {
      target: "t0",
      key: "title",
      label: "Title",
      before: "Task 0",
      after: "Agent",
      by,
      version: "0",
    },
  ]);
  const seen = new Set<unknown>();
  grid.subscribe(() => {
    const { stagedCells, blocks } = grid.state();
    seen.add(stagedCells.get("t0")?.get("title")?.after ?? rowAt(blocks, 0)!.data.title);
  });
  grid.keepChange();
  await settled();
  expect([...seen]).toEqual(["Agent"]);
  expect(rows.title("t0")).toBe("Agent");
  expect(grid.state().stagedCells.size).toBe(0);
});

test("undo of a row out of view leaves what someone else saved, without a conflict", async () => {
  const rows = createMemoryRows({ rows: tasks(3000), getRowId: ({ id }) => id });
  const { grid, press, paste } = await open(rows);
  paste("Mine");
  await settled();
  grid.measure({ top: 25_000 });
  await settled();
  const [row] = await rows.get(["t0"], signal);
  await rows.commit([{ rowId: "t0", key: "title", value: "Theirs", version: row!.version }]);
  press("z", ctrl);
  await settled();
  const [now] = await rows.get(["t0"], signal);
  expect(now!.data.title).toBe("Theirs");
  expect(grid.state().drafts.size).toBe(0);
});

test("a very long paste is refused in words", async () => {
  const { grid, paste } = await open(server(3).source);
  paste("x\n".repeat(200_000));
  expect(grid.state().drafts.size).toBeLessThanOrEqual(3);
});

test("clearing cells that are already empty changes nothing", async () => {
  const onCellsChange = vi.fn();
  const grid = createGrid<Task>(
    {
      source: createMemoryRows({
        rows: tasks(3).map((task) => ({ ...task, title: "" })),
        getRowId: ({ id }) => id,
      }),
      columns,
    },
    { t: translateGroup(dataGridMessages, "en"), locale: () => "en", onCellsChange },
  );
  grid.measure({ size: 100, rowSize: 10 });
  grid.connect();
  grid.extendTo({ row: 2, key: "title" });
  grid.clear(createChange("cell-clear"));
  expect(onCellsChange).not.toHaveBeenCalled();
});

import { expect, test, vi } from "vitest";
import { createChange } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import {
  cellStatus,
  cellValue,
  createGrid,
  createMemoryRows,
  draftAt,
  rowAt,
  type CellEdit,
  type EditResult,
  type GridColumn,
  type GridKey,
  type GridOptions,
  type GridPage,
  type GridQuery,
  type GridSettings,
  type RowSource,
} from "./index.ts";

interface Task {
  id: string;
  title: string;
  points: number | null;
  due: string;
  status: string;
}

const tasks = (count: number): Task[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `t${at}`,
    title: `Task ${at}`,
    points: count - at,
    due: "2026-12-01",
    status: at % 2 === 0 ? "todo" : "done",
  }));

const columns: GridColumn<Task>[] = [
  { key: "title", header: "Title", sortable: true, editable: true },
  { key: "points", header: "Points", type: "number", sortable: true, editable: true },
  { key: "due", header: "Due", type: "date", editable: true },
  {
    key: "status",
    header: "Status",
    options: [
      { value: "todo", label: "To do" },
      { value: "done", label: "Done" },
    ],
    editable: ({ id }) => id !== "t0",
  },
  { key: "id", header: "Id" },
];

const memory = (count: number) =>
  createMemoryRows({
    rows: tasks(count),
    getRowId: ({ id }) => id,
    validate: ({ key, value }) =>
      key === "points" && Number(value) < 0 ? "Points cannot be negative." : undefined,
  });

const key = (name: string, held: Partial<GridKey> = {}): GridKey => ({
  key: name,
  code: "",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  isComposing: false,
  getModifierState: () => false,
  ...held,
});

const open = (
  source: RowSource<Task>,
  options: Partial<GridOptions> = {},
  settings: Partial<GridSettings<Task>> = {},
) => {
  const grid = createGrid<Task>(
    { source, columns, ...settings },
    { t: translateGroup(dataGridMessages, "en"), locale: () => "en", ...options },
  );
  grid.measure({ size: 100, rowSize: 10 });
  const disconnect = grid.connect();
  const press = (name: string, held?: Partial<GridKey>) =>
    grid.press(key(name, held), createChange);
  return {
    grid,
    settings: { source, columns },
    disconnect,
    press,
    keys: (...names: string[]) => names.forEach((name) => press(name)),
    ids: (count = 3) =>
      Array.from({ length: count }, (_, at) => rowAt(grid.state().blocks, at)?.id),
    row: (at: number) => rowAt(grid.state().blocks, at),
    enter: (text: string) => {
      grid.open();
      grid.type(text, false);
      press("Enter");
    },
    draft: (rowId: string, column: string) => draftAt(grid.state().drafts, { rowId, key: column }),
  };
};

const failing = (answers: (() => Promise<readonly EditResult[]>)[]) => {
  const source = memory(10);
  const commits: (readonly CellEdit[])[] = [];
  return {
    commits,
    source: {
      ...source,
      commit: (edits: readonly CellEdit[]) => {
        commits.push(edits);
        return (answers.shift() ?? (() => source.commit(edits)))();
      },
    },
  };
};

const settled = () => new Promise((resolve) => setTimeout(resolve));

const asked = (answer?: (query: GridQuery) => GridPage<Task>) => {
  const questions: {
    query: GridQuery;
    signal: AbortSignal;
    answer: (page?: GridPage<Task>) => Promise<unknown>;
    fail: () => Promise<unknown>;
  }[] = [];
  const all = tasks(1000).map((data) => ({ id: data.id, version: "0", data }));
  const page = ({ offset, limit }: GridQuery): GridPage<Task> => ({
    rows: all.slice(offset, offset + limit),
    total: all.length,
  });
  return {
    questions,
    page,
    query: vi.fn((query: GridQuery, signal: AbortSignal) => {
      const { promise, resolve, reject } = Promise.withResolvers<GridPage<Task>>();
      questions.push({
        query,
        signal,
        answer: (given = (answer ?? page)(query)) => {
          resolve(given);
          return settled();
        },
        fail: () => {
          reject(new Error("offline"));
          return settled();
        },
      });
      return promise;
    }),
  };
};

test("shows rows at once from a source that answers at once, and asks only for blocks in view", () => {
  const source = memory(1000);
  const query = vi.fn(source.query);
  const { grid, ids } = open({ ...source, query });
  expect(ids()).toEqual(["t0", "t1", "t2"]);
  expect(grid.state()).toMatchObject({ total: 1000, loading: false, span: { start: 0 } });
  expect(query).toHaveBeenCalledTimes(1);
  grid.measure({ top: 5003 });
  expect(grid.state().span).toEqual({ start: 496, count: 22 });
  expect(query.mock.calls.map(([{ offset }]) => offset)).toEqual([0, 400, 500]);
  expect(rowAt(grid.state().blocks, 500)!.id).toBe("t500");
  grid.measure({ top: 9900 });
  expect(grid.state().span).toEqual({ start: 978, count: 22 });
});

test("keeps the same rows drawn while the view moves less than one step", () => {
  const { grid } = open(memory(1000));
  grid.measure({ top: 500 });
  const { span } = grid.state();
  grid.measure({ top: 519 });
  expect(grid.state().span).toBe(span);
});

test("loads nothing while it has no size, and starts when it gets one", () => {
  const source = memory(10);
  const query = vi.fn(source.query);
  const grid = createGrid<Task>(
    { source: { ...source, query }, columns },
    { t: translateGroup(dataGridMessages), locale: () => "en" },
  );
  grid.connect();
  expect(query).not.toHaveBeenCalled();
  grid.measure({ size: 100, rowSize: 10 });
  expect(grid.state().total).toBe(10);
});

test("shows the old rows until the new order is here, and ignores the answer it replaced", async () => {
  const source = asked();
  const { grid, ids } = open(source);
  expect(grid.state()).toMatchObject({ loading: true, total: null });
  await source.questions[0]!.answer();
  expect(grid.state().loading).toBe(false);
  grid.toggleSort("title", createChange("sort-press"));
  grid.toggleSort("title", createChange("sort-press"));
  expect(source.questions[1]!.signal.aborted).toBe(true);
  expect(grid.state()).toMatchObject({ loading: true, sorts: [{ direction: "descending" }] });
  await source.questions[1]!.answer({ rows: [], total: 0 });
  expect(ids()).toEqual(["t0", "t1", "t2"]);
  const { order } = grid.state();
  const rows = tasks(1000).toReversed();
  await source.questions[2]!.answer({
    rows: rows.slice(0, 100).map((data) => ({ id: data.id, version: "0", data })),
    total: 1000,
  });
  expect(ids()).toEqual(["t999", "t998", "t997"]);
  expect(grid.state().order).not.toBe(order);
  expect(grid.state().loading).toBe(false);
});

test("drops a request for rows that scrolled away before they came", async () => {
  const source = asked();
  const { grid } = open(source);
  await source.questions[0]!.answer();
  grid.measure({ top: 5500 });
  grid.measure({ top: 7500 });
  expect(source.questions.map(({ query }) => query.offset)).toEqual([0, 500, 700]);
  expect(source.questions.map(({ signal }) => signal.aborted)).toEqual([false, true, false]);
});

test("says when rows could not load, waits, and loads them again when asked", async () => {
  const source = asked();
  const { grid, ids } = open(source);
  await source.questions[0]!.fail();
  expect(grid.state()).toMatchObject({
    loading: false,
    failure: { cause: new Error("offline") },
    announcement: "The rows could not be loaded.",
  });
  expect(source.questions).toHaveLength(1);
  grid.reload();
  await source.questions[1]!.answer();
  expect(grid.state().failure).toBeNull();
  expect(ids(1)).toEqual(["t0"]);
});

test("patches changed rows in place, without sorting or asking for the page again", async () => {
  const source = memory(10);
  const query = vi.fn(source.query);
  const { ids, row } = open(
    { ...source, query },
    { defaultSorts: [{ key: "points", direction: "ascending" }] },
  );
  expect(ids()).toEqual(["t9", "t8", "t7"]);
  await source.commit([{ rowId: "t9", key: "points", value: 500, version: "0" }]);
  expect(ids()).toEqual(["t9", "t8", "t7"]);
  expect(row(0)).toMatchObject({ version: "1", data: { points: 500 } });
  expect(query).toHaveBeenCalledTimes(1);
});

test("asks for the loaded blocks again when the source cannot give single rows", async () => {
  const { get: _, ...source } = memory(10);
  const query = vi.fn(source.query);
  const { row } = open({ ...source, query });
  await source.commit([{ rowId: "t0", key: "points", value: 500, version: "0" }]);
  expect(query).toHaveBeenCalledTimes(2);
  expect(row(0)!.data.points).toBe(500);
});

test("asks again for a row that changed while its block was on the way", async () => {
  const source = asked();
  let report!: (ids: readonly string[]) => void;
  const { row, grid } = open({
    query: source.query,
    subscribe: (listener) => {
      report = listener;
      return () => {};
    },
    get: (ids) =>
      ids.map((id) => ({ id, version: "7", data: { ...tasks(1)[0]!, id, title: "New" } })),
  });
  report(["t1"]);
  await source.questions[0]!.answer();
  expect(row(1)).toMatchObject({ version: "7", data: { title: "New" } });
  expect(row(2)!.version).toBe("0");
  expect(grid.state().loading).toBe(false);
});

test("moves with the keys and stays inside the grid", () => {
  const { grid, press, keys } = open(memory(100));
  const at = () => [grid.state().active.row, grid.state().active.key];
  keys("ArrowUp", "ArrowUp", "ArrowLeft");
  expect(at()).toEqual([-1, "title"]);
  keys("ArrowDown", "ArrowDown", "ArrowRight");
  expect(at()).toEqual([1, "points"]);
  keys("End");
  expect(at()).toEqual([1, "id"]);
  keys("PageDown");
  expect(at()).toEqual([10, "id"]);
  press("End", { ctrlKey: true });
  expect(at()).toEqual([99, "id"]);
  keys("Home", "PageUp");
  expect(at()).toEqual([90, "title"]);
  press("Home", { metaKey: true });
  expect(at()).toEqual([0, "title"]);
  grid.press(key("ArrowLeft"), createChange, true);
  expect(at()).toEqual([0, "points"]);
  expect(press("ArrowDown", { altKey: true })).toBeUndefined();
});

test("shows an edit at once, saves it, and leaves the row in its place", async () => {
  const onCellsChange = vi.fn();
  const { grid, enter, keys, draft, row, ids } = open(memory(10), {
    onCellsChange,
    defaultSorts: [{ key: "points", direction: "ascending" }],
  });
  keys("ArrowRight");
  enter("500");
  expect(draft("t9", "points")).toMatchObject({ value: 500, status: "saving" });
  expect(grid.state().active).toEqual({ row: 1, key: "points" });
  expect(onCellsChange.mock.calls[0]![0]).toEqual([
    { rowId: "t9", key: "points", value: 500, before: 1, version: "0" },
  ]);
  expect(onCellsChange.mock.calls[0]![1]).toMatchObject({ reason: "cell-edit" });
  await settled();
  expect(grid.state().drafts.size).toBe(0);
  expect(row(0)!.data.points).toBe(500);
  expect(ids()).toEqual(["t9", "t8", "t7"]);
  enter("2");
  expect(onCellsChange).toHaveBeenCalledTimes(1);
});

test("shows a saved value also when the source neither reports nor gives single rows", async () => {
  const { get: _get, subscribe: _subscribe, ...source } = memory(10);
  const { grid, enter, row, draft } = open(source);
  enter("Renamed");
  await settled();
  expect(grid.state().drafts.size).toBe(0);
  expect(row(0)).toMatchObject({ version: "1", data: { title: "Renamed" } });
  enter("Again");
  expect(draft("t1", "title")).toMatchObject({ value: "Again", version: "0" });
});

test("typing replaces text and numbers, and starts a date or a choice from its value", () => {
  const { grid, press, keys } = open(memory(10));
  const typed = () => {
    expect(press("x")).toBe("typing");
    const { text } = grid.state().editor!;
    keys("Escape");
    return text;
  };
  keys("ArrowDown");
  expect(typed()).toBe("");
  keys("F2");
  expect(grid.state().editor!.text).toBe("Task 1");
  keys("Escape", "ArrowRight", "ArrowRight");
  expect(typed()).toBe("2026-12-01");
  keys("ArrowRight");
  expect(typed()).toBe("done");
  keys("ArrowRight");
  expect(press("x")).toBeUndefined();
  expect(grid.state().editor).toBeNull();
  keys("ArrowLeft", "ArrowUp");
  expect(press("Enter")).toBeUndefined();
  expect(press("c", { ctrlKey: true })).toBeUndefined();
});

test("keeps a value it cannot read in the open editor, whichever way the person leaves", () => {
  const { grid, enter, keys, press } = open(memory(10));
  keys("ArrowRight");
  enter("many");
  expect(grid.state().editor).toMatchObject({ text: "many", problem: "Enter a number." });
  expect(grid.state().announcement).toBe("Enter a number.");
  expect(grid.activate({ row: 4, key: "title" }, createChange("cell-edit"))).toBe(false);
  expect(press("Tab")).toBe("done");
  expect(grid.state().active).toEqual({ row: 0, key: "points" });
  grid.type("12", false);
  expect(grid.state().editor!.problem).toBeNull();
  press("Tab");
  expect(grid.state()).toMatchObject({ editor: null, active: { row: 0, key: "due" } });
  grid.open();
  grid.type("", true);
  press("Enter");
  expect(grid.state().editor!.problem).toBe("Enter a full date.");
  expect(press("Enter", { isComposing: true })).toBeUndefined();
  expect(press("Enter", { keyCode: 229 })).toBeUndefined();
});

test("changes nothing when an editor closes as it opened, or an empty cell is cleared", () => {
  const onCellsChange = vi.fn();
  const rows = tasks(2).map((task) => ({ ...task, due: "2026-12-01T09:30:00Z", points: null }));
  const { keys } = open(createMemoryRows({ rows, getRowId: ({ id }) => id }), { onCellsChange });
  keys("ArrowRight", "Delete", "F2", "Enter", "ArrowRight", "F2", "Enter");
  expect(onCellsChange).not.toHaveBeenCalled();
});

test("does not leave an open editor on another row when the order changes", () => {
  const { grid, keys, draft, settings } = open(memory(300));
  const sorts = [{ key: "points", direction: "ascending" as const }];
  grid.open();
  grid.type("Kept", false);
  grid.update({ ...settings, sorts });
  expect(grid.state().editor).toBeNull();
  expect(draft("t0", "title")!.value).toBe("Kept");
  keys("ArrowRight", "F2");
  grid.type("many", false);
  grid.update({ ...settings, sorts: [] });
  grid.update({
    ...settings,
    sorts,
    filters: [{ key: "title", operator: "is", values: ["none"] }],
  });
  expect(grid.state()).toMatchObject({
    editor: null,
    announcement: "Points: many was not saved. Enter a number.",
  });
});

const remote = (rows: ReturnType<typeof memory>, field: string, value: unknown) =>
  rows.commit([{ rowId: "t0", key: field, value, version: "0" }]);

test("asks before it replaces a value that changed while the editor was open", async () => {
  const rows = memory(3);
  const { grid, keys, draft } = open(rows);
  grid.open();
  await remote(rows, "title", "Theirs");
  keys("Enter");
  expect(draft("t0", "title")).toBeUndefined();
  keys("ArrowUp", "F2");
  await remote(rows, "points", 5);
  grid.type("Mine", false);
  await rows.commit([{ rowId: "t0", key: "title", value: "Again", version: "1" }]);
  keys("Enter");
  await settled();
  expect(draft("t0", "title")).toMatchObject({ status: "conflict", current: "Again" });
});

test("does not conflict with its own save when the cell is edited again meanwhile", async () => {
  const { grid, keys, enter, draft, settings } = open(memory(3));
  enter("One");
  keys("ArrowUp", "F2");
  await settled();
  grid.type("Two", false);
  keys("Enter");
  await settled();
  expect(draft("t0", "title")).toBeUndefined();
  expect(rowAt(grid.state().blocks, 0)!.data.title).toBe("Two");
  expect(settings.source).toBeDefined();
});

test("saves what is typed while a new order is on the way, and when its column goes", async () => {
  const rows = memory(300);
  const { grid } = open({ ...rows, query: async (query, signal) => rows.query(query, signal) });
  await settled();
  grid.toggleSort("points", createChange("sort-press"));
  grid.open();
  grid.type("Precious", false);
  await settled();
  expect(grid.state().editor).toBeNull();
  const title = async () => (await rows.get(["t0"], AbortSignal.timeout(1000)))[0]!.data.title;
  expect(await title()).toBe("Precious");
  const other = memory(3);
  const second = open(other);
  second.grid.open();
  second.grid.type("Kept", false);
  second.grid.update({ source: other, columns: columns.slice(1) });
  await settled();
  expect(second.grid.state().editor).toBeNull();
  expect((await other.get(["t0"], AbortSignal.timeout(1000)))[0]!.data.title).toBe("Kept");
});

test("sends every accepted edit to its own source when the source is replaced", async () => {
  const rows = memory(3);
  const { grid, keys } = open(rows);
  grid.open();
  grid.type("Named", false);
  keys("Tab", "F2");
  grid.type("7", false);
  keys("Enter");
  grid.update({ source: memory(3), columns });
  await settled();
  expect((await rows.get(["t0"], AbortSignal.timeout(1000)))[0]!.data).toMatchObject({
    title: "Named",
    points: 7,
  });
  expect(grid.state().drafts.size).toBe(0);
});

test("sends a waiting edit also when the grid goes away while a saved row is read", async () => {
  const rows = memory(3);
  const { subscribe: _, ...quiet } = rows;
  const { grid, keys, disconnect } = open({ ...quiet, get: () => new Promise(() => {}) });
  grid.open();
  grid.type("Named", false);
  keys("Tab", "F2");
  grid.type("7", false);
  keys("Enter");
  await settled();
  disconnect();
  await settled();
  expect((await rows.get(["t0"], AbortSignal.timeout(1000)))[0]!.data.points).toBe(7);
});

test("stays on its record when rows are added above it", () => {
  let list = tasks(3);
  const listeners: ((ids: readonly string[]) => void)[] = [];
  const source: RowSource<Task> = {
    query: () => ({
      rows: list.map((data) => ({ id: data.id, version: "0", data })),
      total: list.length,
    }),
    subscribe: (listener) => {
      listeners.push(listener);
      return () => listeners.splice(0);
    },
  };
  const { grid, keys } = open(source);
  keys("ArrowDown");
  list = [{ ...list[0]!, id: "new" }, ...list];
  for (const listener of listeners) listener([]);
  expect(grid.state().active).toEqual({ row: 2, key: "title" });
});

test("keeps an unreadable value when an open editor is opened again", () => {
  const { grid, enter, keys } = open(memory(3));
  keys("ArrowRight");
  enter("lots");
  expect(grid.open()).toBe(false);
  expect(grid.state().editor).toMatchObject({ text: "lots", problem: "Enter a number." });
});

test("offers an edit again when the answer to its save makes no sense", async () => {
  const { source } = failing([() => Promise.resolve(undefined as never)]);
  const { enter, draft } = open(source);
  enter("Renamed");
  await settled();
  expect(draft("t0", "title")).toMatchObject({ status: "unsaved", value: "Renamed" });
});

test("does not sort while the open editor holds a value it cannot read", () => {
  const { grid, enter, keys } = open(memory(10));
  keys("ArrowRight");
  enter("many");
  grid.toggleSort("title", createChange("sort-press"));
  expect(grid.state()).toMatchObject({ sorts: [], editor: { text: "many" } });
});

test("says that an edit was not saved also when its row is out of view", async () => {
  const { source } = failing([() => Promise.reject(new Error("offline"))]);
  const { grid, enter } = open(source);
  enter("Renamed");
  grid.update({ source, columns, filters: [{ key: "title", operator: "is", values: ["none"] }] });
  await settled();
  expect(grid.state().announcement).toBe(
    "Title, in a row out of view: This change is not saved yet.",
  );
});

test("uses the parse and the message of a column", () => {
  const price: GridColumn<Task> = {
    key: "points",
    header: "Price",
    editable: true,
    format: (value) => `$${String(value)}`,
    parse: (text) => {
      if (text === "") throw new Error("A price is needed.");
      return Number(text.replace("$", ""));
    },
  };
  const { grid, enter, keys, draft } = open(memory(3), {}, { columns: [price] });
  keys("Delete");
  expect(grid.state()).toMatchObject({ announcement: "A price is needed." });
  enter("$x");
  expect(grid.state().editor!.problem).toBe("This value does not fit here.");
  grid.type("$8", false);
  keys("Enter");
  expect(draft("t0", "points")!.value).toBe(8);
});

test("clears a cell, but not one that cannot be edited", async () => {
  const { keys, press, row } = open(memory(3));
  keys("ArrowRight", "Delete", "ArrowRight", "ArrowRight");
  expect(press("Backspace")).toBeUndefined();
  await settled();
  expect(row(0)!.data).toMatchObject({ points: null, status: "todo" });
});

const refuse = (_: unknown, details: { cancel: () => void }) => details.cancel();

test("leaves everything as it was when a change is refused", () => {
  const { grid, enter } = open(memory(3), { onCellsChange: refuse, onSortChange: refuse });
  enter("Other");
  grid.toggleSort("title", createChange("sort-press"));
  expect(grid.state()).toMatchObject({ sorts: [], announcement: "", editor: null });
  expect(grid.state().drafts.size).toBe(0);
});

test("sorts up, down and not at all, and says so", () => {
  const { grid, ids, keys } = open(memory(10));
  keys("ArrowUp", "ArrowRight", "Enter");
  expect(ids()).toEqual(["t9", "t8", "t7"]);
  expect(grid.state().announcement).toBe("Sorted by Points, ascending");
  keys("Enter");
  expect(ids()).toEqual(["t0", "t1", "t2"]);
  expect(grid.state().announcement).toBe("Sorted by Points, descending");
  keys("Enter");
  expect(grid.state()).toMatchObject({ sorts: [], announcement: "Sort removed" });
});

test("follows controlled sorts and filters, and keeps the order when they stay the same", () => {
  const source = memory(10);
  const query = vi.fn(source.query);
  const settings = { source: { ...source, query }, columns };
  const { grid, ids } = open(settings.source, {}, { sorts: [] });
  grid.toggleSort("points", createChange("sort-press"));
  expect(ids()).toEqual(["t0", "t1", "t2"]);
  grid.update({ ...settings, sorts: [{ key: "points", direction: "ascending" }] });
  expect(ids()).toEqual(["t9", "t8", "t7"]);
  const asks = query.mock.calls.length;
  grid.update({ ...settings, sorts: [{ key: "points", direction: "ascending" }] });
  expect(query).toHaveBeenCalledTimes(asks);
  grid.update({ ...settings, filters: [{ key: "title", operator: "is", values: ["none"] }] });
  expect(grid.state()).toMatchObject({ total: 0, active: { row: -1 } });
});

test("keeps an edit that could not be saved, says so, and saves it when asked again", async () => {
  const { source, commits } = failing([() => Promise.reject(new Error("offline"))]);
  const { grid, enter, keys, row } = open(source);
  enter("Renamed");
  await settled();
  expect(cellStatus(grid.state().drafts.get("t0"), "title")).toBe("unsaved");
  expect(grid.state().announcement).toBe("Title, row 2: This change is not saved yet.");
  expect(commits).toHaveLength(1);
  keys("ArrowUp");
  expect(grid.problem()).toMatchObject({ status: "unsaved" });
  grid.tryAgain();
  await settled();
  expect(grid.state().drafts.size).toBe(0);
  expect(row(0)!.data.title).toBe("Renamed");
});

test("shows a conflict with the value that is there now, and keeps mine or takes theirs", async () => {
  for (const [choice, title] of [
    ["keepMine", "Mine"],
    ["discard", "Theirs"],
  ] as const) {
    const source = memory(10);
    const { get: _get, subscribe: _subscribe, ...silent } = source;
    const { grid, enter, keys, draft, row } = open(silent);
    await source.commit([{ rowId: "t0", key: "title", value: "Theirs", version: "0" }]);
    enter("Mine");
    await settled();
    expect(draft("t0", "title")).toMatchObject({ status: "conflict", value: "Mine" });
    keys("ArrowUp");
    expect(grid.problem()!.message).toBe("This changed to Theirs in the meantime.");
    expect(grid.state().announcement).toBe("Title, row 2: This changed to Theirs in the meantime.");
    grid[choice]();
    await settled();
    expect(grid.state().drafts.size).toBe(0);
    expect(cellValue(columns[0]!, row(0)!.data)).toBe(title);
  }
});

test("shows why a value was rejected until it is edited or discarded", async () => {
  const { grid, enter, keys } = open(memory(10));
  keys("ArrowRight");
  enter("-4");
  await settled();
  keys("ArrowUp");
  expect(grid.problem()).toMatchObject({
    status: "rejected",
    message: "Points cannot be negative.",
  });
  grid.discard();
  expect(grid.problem()).toBeNull();
});

test("lets go of a source that is replaced", async () => {
  const old = asked();
  const { grid, ids } = open(old);
  await old.questions[0]!.answer();
  grid.toggleSort("title", createChange("sort-press"));
  grid.update({ source: memory(2), columns });
  expect(old.questions[1]!.signal.aborted).toBe(true);
  expect(ids()).toEqual(["t0", "t1", undefined]);
  expect(grid.state().total).toBe(2);
});

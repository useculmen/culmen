import { expect, test } from "vitest";
import { changeAs, createChange } from "../../change.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import { createStagedChanges, type ProposedChange } from "../operate/index.ts";
import {
  createGrid,
  createMemoryRows,
  stagedCount,
  writeToRows,
  type CellEdit,
  type GridColumn,
  type RowSource,
} from "./index.ts";

interface Task {
  id: string;
  title: string;
}

const columns: GridColumn<Task>[] = [{ key: "title", header: "Title", editable: true }];

const open = (change: (source: Required<RowSource<Task>>) => RowSource<Task> = (rows) => rows) => {
  const rows = createMemoryRows<Task>({
    rows: Array.from({ length: 20 }, (_, at) => ({ id: `t${at}`, title: `Task ${at}` })),
    getRowId: ({ id }) => id,
  });
  const source = change(rows);
  const staged = createStagedChanges({ write: writeToRows(source) });
  const grid = createGrid<Task>(
    { source, columns, staged },
    { t: translateGroup(dataGridMessages, "en"), locale: () => "en" },
  );
  grid.measure({ size: 100, rowSize: 10 });
  grid.connect();
  const suggest = (after: string, more: Partial<ProposedChange> = {}) =>
    staged.stage([
      {
        target: "t0",
        key: "title",
        label: "Title",
        before: "Task 0",
        after,
        by: { kind: "agent", id: "a1" },
        ...more,
      },
    ]);
  const title = async () => {
    const [row] = await rows.get(["t0"], new AbortController().signal);
    return row!.data.title;
  };
  return { grid, rows, staged, suggest, title };
};

const settled = () => new Promise((resolve) => setTimeout(resolve, 5));

test("a kept change never overwrites what someone else saved meanwhile", async () => {
  for (const version of [undefined, "0"]) {
    const { grid, rows, suggest, title } = open();
    suggest("Agent", version === undefined ? {} : { version });
    await rows.commit([{ rowId: "t0", key: "title", value: "Theirs", version: "0" }]);
    grid.keepChange();
    await settled();
    expect(await title()).toBe("Theirs");
    expect(grid.problem()!.message).toBe("This changed to Theirs in the meantime.");
    grid.undoChange();
    await settled();
    expect(stagedCount(grid.state().stagedCells)).toBe(0);
    expect(await title()).toBe("Theirs");
  }
});

test("a kept change shows its saved value when the source reports no changes", async () => {
  const { grid, suggest } = open(({ query, get, commit }) => ({ query, get, commit }));
  suggest("Agent");
  grid.keepChange();
  await settled();
  expect(grid.copy()).toBe("Agent");
  expect(stagedCount(grid.state().stagedCells)).toBe(0);
});

test("typing the old value over a staged change undoes the change", async () => {
  const { grid, suggest, title } = open();
  suggest("Agent");
  grid.paste("Task 0", createChange("cell-paste"));
  await settled();
  expect(grid.copy()).toBe("Task 0");
  expect(stagedCount(grid.state().stagedCells)).toBe(0);
  expect(await title()).toBe("Task 0");
});

test("undo after replacing a staged change returns to the value before it", async () => {
  const { grid, staged, suggest, title } = open();
  suggest("Agent");
  grid.paste("Mine", createChange("cell-paste"));
  await settled();
  expect(staged.changes().at(-1)).toMatchObject({ after: "Mine", by: { kind: "person" } });
  grid.press(
    {
      key: "z",
      code: "KeyZ",
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      isComposing: false,
      getModifierState: () => false,
    },
    createChange,
  );
  await settled();
  expect(await title()).toBe("Task 0");
  expect(grid.copy()).toBe("Task 0");
});

test("a keep that fails to reach the server says so and keeps the change", async () => {
  const { grid, suggest } = open((rows) => ({
    ...rows,
    commit: () => Promise.reject(new Error("offline")),
  }));
  suggest("Agent");
  grid.keepChange();
  await settled();
  expect(grid.state().notice).toBe("The changes could not be saved. Try again.");
  expect(grid.copy()).toBe("Agent");
});

test("tells the source who made each edit", async () => {
  const edits: CellEdit[] = [];
  const { grid, staged, suggest } = open((rows) => ({
    ...rows,
    commit: (made) => {
      edits.push(...made);
      return rows.commit(made);
    },
  }));
  suggest("Agent");
  grid.keepChange();
  await settled();
  const paste = (text: string) => grid.paste(text, createChange("cell-paste"));
  paste("Mine");
  await settled();
  changeAs({ source: "agent", agentId: "a2" }, () => paste("Other"));
  await settled();
  await staged.undo([staged.changes().at(-1)!.id]);
  expect(edits.map(({ value, by }) => [value, by])).toEqual([
    ["Agent", { kind: "agent", id: "a1" }],
    ["Mine", { kind: "person", id: "me" }],
    ["Other", { kind: "agent", id: "a2" }],
    ["Mine", { kind: "person", id: "me" }],
  ]);
});

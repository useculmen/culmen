import { expect, test } from "vitest";
import type { ActionContext } from "../bridge/offers.ts";
import { createStagedChanges, type ProposedChange } from "../operate/index.ts";
import { createMemoryRows } from "./memory.ts";
import { offerGrid, type GridOffer } from "./offers.ts";
import { writeToRows } from "./staged-cells.ts";
import type { GridColumn, GridView } from "./view.ts";

interface Task {
  id: string;
  title: string;
  points: number;
  team: string;
}

const columns: GridColumn<Task>[] = [
  { key: "id", header: "Id", sortable: true },
  { key: "title", header: "Title", editable: ({ id }) => id !== "locked" },
  { key: "points", header: "Points", type: "number", sortable: true, editable: true },
  { key: "team", header: "Team", options: ["Core", "Docs"], editable: true },
];

type TaskView = Pick<GridView, "filters" | "sorts" | "groupBy"> & { query?: string; page?: number };

const setUp = (
  first: Partial<TaskView> = {},
  over: Partial<Pick<GridOffer<Task, TaskView>, "filtersOf" | "changeView">> = {},
) => {
  const source = createMemoryRows<Task>({
    rows: [
      { id: "a", title: "One", points: 1, team: "Core" },
      { id: "b", title: "Two", points: 5, team: "Docs" },
      { id: "locked", title: "Three", points: 3, team: "Docs" },
    ],
    getRowId: ({ id }) => id,
  });
  const staged = createStagedChanges({ write: writeToRows(source) });
  let view: TaskView = {
    filters: [],
    sorts: [],
    groupBy: null,
    ...first,
  };
  const actions = offerGrid({
    source,
    columns,
    staged,
    view: {
      key: "view",
      label: "View",
      read: () => view,
      write: (next) => {
        view = next;
      },
    },
    ...over,
  });
  const by = { kind: "agent", id: "planner" } as const;
  const context: ActionContext = {
    by,
    signal: new AbortController().signal,
    change: async (state, value) => {
      await state.write(value);
    },
    stage: (changes, proposed) => {
      changes.stage(proposed.map((change): ProposedChange => ({ ...change, by })));
    },
  };
  const run = async (name: string, inputs: Record<string, unknown>) =>
    actions[name]!.run(inputs, context);
  return { actions, run, staged, source, view: () => view };
};

test("names the columns an agent can sort, filter and edit", () => {
  const { actions } = setUp();
  const keys = (name: string, list: string) =>
    (actions[name]!.spec.inputs[list] as unknown as { of: { key: { options: string[] } } }).of.key
      .options;
  expect(keys("sort", "sorts")).toEqual(["id", "points"]);
  expect(keys("filter", "filters")).toEqual(["id", "title", "points", "team"]);
  expect(keys("editCells", "cells")).toEqual(["title", "points", "team"]);
});

test("reads the rows that match, in the order shown, with the values that wait", async () => {
  const { run } = setUp();
  await run("sort", { sorts: [{ key: "points", direction: "descending" }] });
  expect(
    await run("filter", { filters: [{ key: "team", operator: "is", values: ["Docs"] }] }),
  ).toEqual({ total: 2 });
  await run("editCells", { cells: [{ rowId: "b", key: "points", value: "8" }] });
  expect(await run("readRows", { limit: 1 })).toMatchObject({
    total: 2,
    rows: [{ rowId: "b", points: 5, waitingForPerson: { points: 8 } }],
  });
});

test("stages an edit, and the row changes only when a person keeps it", async () => {
  const { run, staged, source } = setUp();
  await run("editCells", { cells: [{ rowId: "a", key: "team", value: "Docs" }] });
  expect(source.get(["a"], new AbortController().signal)).toMatchObject([
    { data: { team: "Core" } },
  ]);
  await staged.keep(staged.changes().map(({ id }) => id));
  expect(source.get(["a"], new AbortController().signal)).toMatchObject([
    { data: { team: "Docs" } },
  ]);
});

test("stages nothing when one of the cells cannot take its value", async () => {
  const { run, staged } = setUp();
  const good = { rowId: "a", key: "points", value: "2" };
  for (const bad of [
    { rowId: "b", key: "points", value: "many" },
    { rowId: "b", key: "team", value: "Sales" },
    { rowId: "locked", key: "title", value: "Four" },
    { rowId: "gone", key: "title", value: "Four" },
  ])
    await expect(run("editCells", { cells: [good, bad] })).rejects.toThrow(bad.rowId);
  expect(staged.changes()).toEqual([]);
});

test("refuses a filter without its values", async () => {
  await expect(
    setUp().run("filter", { filters: [{ key: "points", operator: "between", values: ["1"] }] }),
  ).rejects.toThrow("points");
});

test("reads and counts what the app says a view shows, and changes a view as the app does", async () => {
  const { run, view } = setUp(
    { query: "o", page: 3 },
    {
      filtersOf: ({ query = "", filters }) => [
        ...filters,
        { key: "title", operator: "contains", values: [query] },
      ],
      changeView: (last, patch) => ({ ...last, ...patch, page: 1 }),
    },
  );
  expect(await run("readRows", { limit: 5 })).toMatchObject({
    total: 2,
    query: "o",
    filters: [],
    rows: [{ title: "One" }, { title: "Two" }],
  });
  const docs = { key: "team", operator: "is", values: ["Docs"] };
  expect(await run("filter", { filters: [docs] })).toEqual({ total: 1 });
  expect(view()).toMatchObject({ query: "o", page: 1, filters: [docs] });
});

test("says nothing of a query that the app does not apply, or that is empty", async () => {
  expect(await setUp({ query: "o" }).run("readRows", { limit: 1 })).not.toHaveProperty("query");
  expect(
    await setUp({ query: " " }, { filtersOf: ({ filters }) => filters }).run("readRows", {
      limit: 1,
    }),
  ).not.toHaveProperty("query");
});

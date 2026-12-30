import { expect, test } from "vitest";
import * as Y from "yjs";
import { yjsRecords } from "../../adapters/yjs.ts";
import type { Actor } from "../runs/events.ts";
import type { RecordPatch } from "../together/index.ts";
import { editCells, finishSaving, noDrafts, startSaving } from "./drafts.ts";
import { createSharedRows } from "./shared.ts";

interface Item {
  id: string;
  name: string;
  count?: number;
}

const everything = { filters: [], sorts: [], offset: 0, limit: 10 };

const open = (...ids: string[]) => {
  const items = yjsRecords<Item>(new Y.Doc().getMap("items"));
  const add = (id: string) =>
    items.change([{ type: "added", id, after: { id, name: id, count: 1 } }]);
  for (const id of ids) add(id);
  const writes: [RecordPatch<Item>[], Actor | undefined][] = [];
  const rows = createSharedRows<Item>({
    ...items,
    change: (patches, by) => {
      writes.push([[...patches], by]);
      items.change(patches, by);
    },
  });
  const read = async () => (await rows.query(everything, new AbortController().signal)).rows;
  const count = (id: string, before: number, after: number) =>
    items.change([{ type: "changed", id, before: { count: before }, after: { count: after } }]);
  return { items, rows, writes, read, add, count };
};

test("an edit of a cell that nobody else changed is saved over an older version", async () => {
  const { rows, read, count } = open("a");
  const { version } = (await read())[0]!;
  count("a", 1, 2);
  const [renamed, counted] = await rows.commit([
    { rowId: "a", key: "name", value: "A", version },
    { rowId: "a", key: "count", value: 9, version },
  ]);
  expect(renamed!.status).toBe("saved");
  const [row] = await read();
  expect(counted).toEqual({ status: "conflict", current: 2, version: "2" });
  expect(renamed).toEqual({ status: "saved", version: row!.version, from: "2" });
  expect(row!.data).toEqual({ id: "a", name: "A", count: 2 });
});

test("a cell that came back to its old value takes the edit", async () => {
  const { rows, read, count } = open("a");
  const { version } = (await read())[0]!;
  count("a", 1, 2);
  await read();
  count("a", 2, 1);
  expect(await rows.commit([{ rowId: "a", key: "count", value: 5, version }])).toMatchObject([
    { status: "saved" },
  ]);
});

test("a paste is one change for each writer, and holds only what changed", async () => {
  const { rows, read, writes } = open("a", "b");
  const [version, other] = (await read()).map((row) => row.version) as [string, string];
  const agent = { kind: "agent", id: "planner" } as const;
  const person = { kind: "person", id: "you" } as const;
  await rows.commit([
    { rowId: "a", key: "name", value: "A", version, by: person },
    { rowId: "a", key: "count", value: 2, version, by: person },
    { rowId: "b", key: "name", value: "b", version: other, by: person },
    { rowId: "b", key: "count", value: 3, version: other, by: agent },
    { rowId: "c", key: "count", value: 3, version, by: agent },
  ]);
  expect(writes).toEqual([
    [
      [
        {
          type: "changed",
          id: "a",
          before: { name: "a", count: 1 },
          after: { name: "A", count: 2 },
        },
      ],
      person,
    ],
    [[{ type: "changed", id: "b", before: { count: 1 }, after: { count: 3 } }], agent],
  ]);
});

test("the grid hears which rows changed, and reads all again when rows come or go", async () => {
  const { items, rows, read, add, count } = open("a", "b");
  const heard: (readonly string[])[] = [];
  const stop = rows.subscribe((ids) => heard.push(ids));
  count("b", 1, 4);
  add("c");
  expect((await read()).map(({ id }) => id)).toEqual(["a", "b", "c"]);
  items.change([{ type: "removed", id: "a", before: items.records()[0]! }]);
  expect(heard).toEqual([["b"], [], []]);
  expect((await read()).map(({ id }) => id)).toEqual(["b", "c"]);
  stop();
  add("d");
  expect(heard).toHaveLength(3);
});

test("a save over a newer version leaves the other edits of the row at theirs", async () => {
  const { rows, read, count } = open("a");
  const { version } = (await read())[0]!;
  const edit = (key: string, value: unknown, before: unknown) =>
    ({ rowId: "a", key, value, before, version }) as const;
  const { drafts, edits } = startSaving(editCells(noDrafts, [edit("name", "A", "a")]));
  count("a", 1, 42);
  const waiting = editCells(drafts, [edit("count", 6, 1)]);
  const settled = finishSaving(waiting, edits, await rows.commit(edits));
  expect(settled.get("a")!.get("count")!.version).toBe(version);
  expect(await rows.commit(startSaving(settled).edits)).toMatchObject([
    { status: "conflict", current: 42 },
  ]);
});

test("a row that is removed and added again counts as changed", async () => {
  const { items, rows, read } = open("a");
  const { version, data } = (await read())[0]!;
  items.change([{ type: "removed", id: "a", before: data }]);
  await read();
  items.change([{ type: "added", id: "a", after: { id: "a", name: "new", count: 1 } }]);
  expect(await rows.commit([{ rowId: "a", key: "name", value: "mine", version }])).toMatchObject([
    { status: "conflict", current: "new" },
  ]);
});

test("rows keep their places when someone else adds one, and the new one is sorted in", async () => {
  const { rows, items, count, add } = open("a", "b", "c");
  const sorts = [{ key: "count", direction: "descending" }] as const;
  const asked = { ...everything, sorts };
  const ids = async () =>
    (await rows.query(asked, new AbortController().signal)).rows.map(({ id }) => id);
  count("b", 1, 5);
  count("c", 1, 3);
  expect(await ids()).toEqual(["b", "c", "a"]);
  count("a", 1, 9);
  expect(await ids()).toEqual(["b", "c", "a"]);
  items.change([{ type: "added", id: "d", after: { id: "d", name: "d", count: 4 } }]);
  expect(await ids()).toEqual(["b", "d", "c", "a"]);
  items.change([{ type: "removed", id: "c", before: items.records()[2]! }]);
  add("e");
  expect(await ids()).toEqual(["b", "d", "a", "e"]);
});

test("a new row joins its group, and an edited row stays in its own until the next sort", async () => {
  const { rows, items } = open("a", "b");
  const asked = { ...everything, groupBy: "name" };
  const groups = async () =>
    (await rows.query(asked, new AbortController().signal)).groups!.map(({ key, count }) => [
      key,
      count,
    ]);
  expect(await groups()).toEqual([
    ["a", 1],
    ["b", 1],
  ]);
  items.change([{ type: "changed", id: "a", before: { name: "a" }, after: { name: "z" } }]);
  items.change([{ type: "added", id: "c", after: { id: "c", name: "b" } }]);
  items.change([{ type: "added", id: "d", after: { id: "d", name: "d" } }]);
  expect(await groups()).toEqual([
    ["a", 1],
    ["b", 2],
    ["d", 1],
  ]);
});

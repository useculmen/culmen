import { expect, test, vi } from "vitest";
import { checkAction } from "../../contract.ts";
import { createMemoryRows, gridActions, type GridQuery } from "./index.ts";

const invoices = [
  { id: "a", customer: "Zed", total: 90, due: "2026-12-01" },
  { id: "b", customer: "Ada", total: 1000, due: "" },
  { id: "c", customer: "Ada", total: 200, due: "2026-11-01" },
];

const source = () =>
  createMemoryRows({
    rows: invoices,
    getRowId: ({ id }) => id,
    validate: ({ key, value }) =>
      key === "total" && Number(value) < 0 ? "A total cannot be negative." : undefined,
  });

const read = async (rows: ReturnType<typeof source>, query: Partial<GridQuery> = {}) =>
  rows.query({ filters: [], sorts: [], offset: 0, limit: 10, ...query }, AbortSignal.timeout(1000));

const ids = async (query: Partial<GridQuery>) => {
  const page = await read(source(), query);
  return page.rows.map(({ id }) => id);
};

test("filters, sorts and pages, with empty values last in both directions", async () => {
  expect(await ids({ sorts: [{ key: "total", direction: "ascending" }] })).toEqual(["a", "c", "b"]);
  expect(await ids({ sorts: [{ key: "due", direction: "ascending" }] })).toEqual(["c", "a", "b"]);
  expect(await ids({ sorts: [{ key: "due", direction: "descending" }] })).toEqual(["a", "c", "b"]);
  expect(
    await ids({
      sorts: [
        { key: "customer", direction: "ascending" },
        { key: "total", direction: "descending" },
      ],
    }),
  ).toEqual(["b", "c", "a"]);
  const page = await read(source(), {
    filters: [{ key: "customer", operator: "is", values: ["Ada"] }],
    limit: 1,
  });
  expect(page).toMatchObject({ total: 2, rows: [{ id: "b" }] });
});

test("groups in the order of the data, and leaves the rows of a closed group out", async () => {
  const query = {
    groupBy: "customer",
    sorts: [{ key: "total", direction: "descending" }],
  } as const;
  const groups = [
    { key: "Zed", value: "Zed", count: 1 },
    { key: "Ada", value: "Ada", count: 2 },
  ];
  expect(await read(source(), query)).toMatchObject({
    rows: [{ id: "a" }, { id: "b" }, { id: "c" }],
    total: 3,
    groups,
  });
  expect(await read(source(), { ...query, collapsedGroups: ["Zed"], limit: 1 })).toMatchObject({
    rows: [{ id: "b" }],
    total: 2,
    groups,
  });
});

test("goes on with the order it found for the same filters and sorts, also after a save", async () => {
  const rows = source();
  const getValue = vi.fn((row: object, key: string) => (row as Record<string, unknown>)[key]);
  const counted = createMemoryRows({ rows: invoices, getRowId: ({ id }) => id, getValue });
  const order = { filters: [], sorts: [{ key: "total", direction: "ascending" as const }] };
  const idsOf = async (from: ReturnType<typeof source>, query: Partial<GridQuery>) =>
    (await read(from, query)).rows.map(({ id }) => id);
  expect(await idsOf(counted, { ...order, limit: 1 })).toEqual(["a"]);
  const reads = getValue.mock.calls.length;
  expect(await idsOf(counted, { ...order, offset: 1 })).toEqual(["c", "b"]);
  expect(getValue).toHaveBeenCalledTimes(reads);

  expect(await idsOf(rows, order)).toEqual(["a", "c", "b"]);
  await rows.commit([{ rowId: "a", key: "total", value: 5000, version: "0" }]);
  expect(await idsOf(rows, order)).toEqual(["a", "c", "b"]);
  expect(await idsOf(rows, { ...order, sorts: [...order.sorts] })).toEqual(["c", "b", "a"]);
});

test("gives the rows with these ids as they are now", async () => {
  const rows = source();
  await rows.commit([{ rowId: "b", key: "total", value: 5, version: "0" }]);
  expect(await rows.get(["b", "gone"], AbortSignal.timeout(1000))).toEqual([
    { id: "b", version: "1", data: { ...invoices[1], total: 5 } },
  ]);
});

test("saves edits to one row together and tells subscribers once", async () => {
  const rows = source();
  const listener = vi.fn();
  rows.subscribe(listener);
  expect(
    await rows.commit([
      { rowId: "a", key: "total", value: 95, version: "0" },
      { rowId: "a", key: "customer", value: "Zoe", version: "0" },
    ]),
  ).toEqual([
    { status: "saved", version: "1" },
    { status: "saved", version: "1" },
  ]);
  expect(listener.mock.calls).toEqual([[["a"]]]);
  expect((await read(rows)).rows[0]).toEqual({
    id: "a",
    version: "1",
    data: { id: "a", customer: "Zoe", total: 95, due: "2026-12-01" },
  });
});

test("reports a conflict instead of overwriting a newer value", async () => {
  const rows = source();
  await rows.commit([{ rowId: "a", key: "total", value: 95, version: "0" }]);
  expect(
    await rows.commit([
      { rowId: "a", key: "total", value: 80, version: "0" },
      { rowId: "b", key: "total", value: -1, version: "0" },
      { rowId: "gone", key: "total", value: 1, version: "0" },
    ]),
  ).toEqual([
    { status: "conflict", current: 95, version: "1" },
    { status: "rejected", message: "A total cannot be negative." },
    { status: "rejected", message: "This row no longer exists." },
  ]);
  expect((await read(rows)).rows[0]!.data.total).toBe(95);
});

test("saves nothing when a check throws", async () => {
  const rows = createMemoryRows({
    rows: invoices,
    getRowId: ({ id }) => id,
    validate: ({ rowId }) => {
      if (rowId === "b") throw new Error("offline");
      return undefined;
    },
  });
  await expect(
    rows.commit([
      { rowId: "a", key: "total", value: 95, version: "0" },
      { rowId: "b", key: "total", value: 95, version: "0" },
    ]),
  ).rejects.toThrow("offline");
  expect((await read(rows)).rows[0]!.version).toBe("0");
});

test("checks what an agent sends before it reaches the grid", () => {
  const edit = { rowId: "a", key: "total" };
  expect(checkAction(gridActions, "editCells", { cells: [{ ...edit, value: "95" }] })).toEqual([]);
  expect(checkAction(gridActions, "editCells", { cells: [edit] })).toMatchObject([
    { name: "cells[0].value" },
  ]);
  const filter = { key: "total", operator: "near", values: ["95"] };
  expect(checkAction(gridActions, "filter", { filters: [filter] })).toMatchObject([
    { name: "filters[0].operator" },
  ]);
});

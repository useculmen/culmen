import { expect, test, vi } from "vitest";
import type { FilterRule } from "../../filter.ts";
import {
  connectRows,
  createMemoryRows,
  serveRows,
  type GridOrder,
  type RowSource,
} from "../grid/index.ts";
import {
  connectPivot,
  createMemoryPivot,
  servePivot,
  type PivotCell,
  type PivotQuery,
} from "../pivot/index.ts";
import { createColumnarTable } from "./index.ts";

interface Order {
  id: string;
  customer: string | null;
  code: string;
  amount: number | null;
  weight: number;
  placed: Date | null;
  paid: boolean;
}

const { signal } = new AbortController();

const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
    return (state >>> 8) / 2 ** 24;
  };
};

const ordersFrom = (seed: number, count: number): Order[] => {
  const random = createRandom(seed);
  const pick = <V>(values: readonly V[]) => values[Math.floor(random() * values.length)]!;
  return Array.from({ length: count }, (_, at) => ({
    id: `o${at}`,
    customer: pick(["Zoë", "zoe", "Ana", "ana 10", "ana 9", "Émile", "-", "", null, "Bo"]),
    code: `Part ${Math.floor(random() * 1e6)}${pick(["", "a", "B", " é", "-2", "/10"])}`,
    amount: pick([null, 0, -0, 5, -3.25, 1e9, Math.round(random() * 1e5) / 100]),
    weight: pick([-1, 1]) * random() ** 9 * 1e6,
    placed: pick([null, new Date(Date.UTC(2026, Math.floor(random() * 12), 1, 12))]),
    paid: random() < 0.5,
  }));
};

const types = {
  id: "text",
  customer: "text",
  code: "text",
  amount: "number",
  weight: "number",
  placed: "date",
  paid: "text",
} as const;

const tableOf = (rows: readonly Order[]) => {
  const table = createColumnarTable<Order>({ columns: types, rowId: "id" });
  table.add(rows);
  return table;
};

const memoryOf = (rows: readonly Order[]) =>
  createMemoryRows<Order>({ rows, getRowId: ({ id }) => id });

const filters: readonly (readonly FilterRule[])[] = [
  [],
  [{ key: "customer", operator: "contains", values: ["AN"] }],
  [{ key: "customer", operator: "empty", values: [] }],
  [{ key: "customer", operator: "is-not", values: ["Ana", "Bo"] }],
  [{ key: "amount", operator: "between", values: ["-4", "400"] }],
  [{ key: "amount", operator: "at-least", values: ["5"] }],
  [{ key: "amount", operator: "at-most", values: [""] }],
  [{ key: "amount", operator: "is", values: ["5.0", "0"] }],
  [{ key: "amount", operator: "is", values: [] }],
  [{ key: "amount", operator: "not-empty", values: [] }],
  [{ key: "amount", operator: "contains", values: ["3"] }],
  [{ key: "placed", operator: "is", values: ["2026-03-01"] }],
  [{ key: "placed", operator: "is-not", values: ["2026-03-01"] }],
  [{ key: "placed", operator: "between", values: ["2026-02-31", "2026-07-01"] }],
  [{ key: "placed", operator: "at-most", values: ["2026-05-01T12:00:00Z"] }],
  [{ key: "nothing", operator: "is", values: ["1"] }],
  [
    { key: "paid", operator: "is", values: ["true"] },
    {
      match: "any",
      rules: [
        { key: "weight", operator: "at-most", values: ["0"] },
        { key: "customer", operator: "contains", values: [""] },
        {
          match: "all",
          rules: [
            { key: "amount", operator: "at-least", values: ["100"] },
            { key: "code", operator: "contains", values: ["b"] },
          ],
        },
      ],
    },
  ],
  [{ key: "amount", operator: "empty", values: [] }],
  [{ key: "placed", operator: "empty", values: [] }],
];

const answerOf = async (source: Required<RowSource<Order>>, order: GridOrder) => {
  const page = await source.query({ ...order, offset: 0, limit: 5000 }, signal);
  const ids = ["o1", "o2", "o3", "gone"];
  return {
    ids: page.rows.map(({ id }) => id),
    total: page.total,
    groups: page.groups?.map(({ key, count }) => [key, count]),
    places: await source.locate(ids, order, signal),
  };
};

const expectSame = async (rows: readonly Order[], orders: readonly GridOrder[]) => {
  const [table, memory] = [tableOf(rows), memoryOf(rows)];
  for (const order of orders)
    expect(await answerOf(table.rows, order), JSON.stringify(order)).toEqual(
      await answerOf(memory, order),
    );
};

const cellsByPath = (cells: readonly PivotCell[]) =>
  new Map(cells.map(({ row, column, values }) => [JSON.stringify([row, column]), values]));

test("filters the same rows as rows in memory", async () => {
  await expectSame(
    ordersFrom(1, 1500),
    filters.map((rules) => ({ filters: rules, sorts: [] })),
  );
});

test("sorts in the same order as rows in memory, with missing values last", async () => {
  const keys = Object.keys(types);
  await expectSame(
    ordersFrom(2, 3000),
    keys.flatMap((key) =>
      (["ascending", "descending"] as const).flatMap((direction) => [
        { filters: [], sorts: [{ key, direction }] },
        {
          filters: filters[3]!,
          sorts: [
            { key: "customer", direction },
            { key, direction },
          ],
        },
      ]),
    ),
  );
});

test("sorts by the next key where infinite numbers tie, as rows in memory do", async () => {
  const [first, second, third] = ordersFrom(6, 3);
  const rows = [
    { ...first!, amount: Infinity, weight: 2 },
    { ...second!, amount: Infinity, weight: 1 },
    { ...third!, amount: -Infinity, weight: 0 },
  ];
  const sorts = [
    { key: "amount", direction: "descending" },
    { key: "weight", direction: "ascending" },
  ] as const;
  expect((await answerOf(memoryOf(rows), { filters: [], sorts })).ids).toEqual(["o1", "o0", "o2"]);
  await expectSame(rows, [{ filters: [], sorts }]);
});

test("groups the same way as rows in memory", async () => {
  await expectSame(
    ordersFrom(3, 800),
    ["customer", "amount", "placed", "paid", "nothing"].flatMap((groupBy) => [
      { filters: [], sorts: [], groupBy },
      { filters: filters[4]!, sorts: [{ key: "weight", direction: "descending" }], groupBy },
      {
        filters: [],
        sorts: [{ key: "code", direction: "ascending" }],
        groupBy,
        collapsedGroups: ["Bo", "5", "true", ""],
      },
    ]),
  );
});

test("gives the same pivot cells as rows in memory", async () => {
  const rows = ordersFrom(4, 1200);
  const [table, memory] = [tableOf(rows), createMemoryPivot({ rows })];
  const measures = [
    { key: "amount", summary: "sum" },
    { key: "amount", summary: "average" },
    { key: "weight", summary: "min" },
    { key: "weight", summary: "max" },
    { key: "customer", summary: "count" },
    { key: "placed", summary: "count" },
  ] as const;
  const layouts: readonly PivotQuery[] = [
    { rows: [], columns: [], measures, filters: [] },
    { rows: ["customer"], columns: ["paid"], measures, filters: [] },
    { rows: ["customer", "amount"], columns: ["placed", "paid"], measures, filters: filters[16]! },
    { rows: ["customer"], columns: [], measures, filters: filters[15]! },
  ];
  for (const layout of layouts) {
    const cells = cellsByPath(await table.pivot.query(layout, signal));
    const wanted = cellsByPath(await memory.query(layout, signal));
    expect(new Set(cells.keys())).toEqual(new Set(wanted.keys()));
    for (const [key, values] of wanted)
      for (const [at, value] of values.entries())
        if (value === null) expect(cells.get(key)![at], key).toBeNull();
        else expect(cells.get(key)![at], key).toBeCloseTo(value, 4);
  }
});

test("an edit keeps the row in its place until the order changes", async () => {
  const table = createColumnarTable<{ id: number; points: number }>({
    columns: { id: "number", points: "number" },
    rowId: "id",
    validate: ({ value }) => (value === 13 ? "Not 13." : undefined),
  });
  table.addColumns({ id: Float64Array.of(30, 10, 20), points: [3, 1, 2] });
  const changed = vi.fn();
  table.rows.subscribe(changed);
  const sorts = [{ key: "points", direction: "ascending" }] as const;
  const idsOf = async (order: GridOrder) =>
    (await table.rows.query({ ...order, offset: 0, limit: 9 }, signal)).rows.map(({ id }) => id);
  expect(await idsOf({ filters: [], sorts })).toEqual(["10", "20", "30"]);
  const edit = { rowId: "10", key: "points", version: "0" };
  expect(
    await table.rows.commit([
      { ...edit, value: 9 },
      { ...edit, rowId: "20", value: 13 },
      { ...edit, rowId: "30", value: "many" },
      { ...edit, rowId: "40", value: 1 },
      { ...edit, rowId: "20", value: 1, version: "7" },
    ]),
  ).toEqual([
    { status: "saved", version: "1" },
    { status: "rejected", message: "Not 13." },
    { status: "rejected", message: 'A column of type "number" cannot hold "many".' },
    { status: "rejected", message: "This row no longer exists." },
    { status: "conflict", current: 2, version: "0" },
  ]);
  expect(changed).toHaveBeenCalledExactlyOnceWith(["10"]);
  expect(await table.rows.get(["10"], signal)).toEqual([
    { id: "10", version: "1", data: { id: 10, points: 9 } },
  ]);
  expect(await idsOf({ filters: [], sorts })).toEqual(["10", "20", "30"]);
  await idsOf({ filters: [], sorts: [] });
  expect(await idsOf({ filters: [], sorts })).toEqual(["20", "30", "10"]);
  table.add([{ id: 40, points: 0 }]);
  expect(changed).toHaveBeenLastCalledWith([]);
  expect(await idsOf({ filters: [], sorts })).toEqual(["40", "20", "30", "10"]);
  expect(await table.rows.get(["40"], signal)).toHaveLength(1);
});

test("filters again after an edit when only the sort changes", async () => {
  const table = createColumnarTable<{ points: number }>({ columns: { points: "number" } });
  table.addColumns({ points: [3, 1, 2] });
  const rules = [{ key: "points", operator: "at-most", values: ["5"] }] as const;
  const totalOf = async (sorts: GridOrder["sorts"]) =>
    (await table.rows.query({ filters: rules, sorts, offset: 0, limit: 9 }, signal)).total;
  expect(await totalOf([])).toBe(3);
  await table.rows.commit([{ rowId: "1", key: "points", value: 9, version: "0" }]);
  expect(await totalOf([])).toBe(3);
  expect(await totalOf([{ key: "points", direction: "ascending" }])).toBe(2);
});

test("finds a row by a number that a text column holds as its id", async () => {
  const table = createColumnarTable<{ id: number; name: string }>({
    columns: { id: "text", name: "text" },
    rowId: "id",
  });
  table.add([{ id: 5, name: "Ana" }]);
  expect(await table.rows.commit([{ rowId: "5", key: "name", value: "Bo", version: "0" }])).toEqual(
    [{ status: "saved", version: "1" }],
  );
});

test("one worker serves a grid and a pivot table, and skips a question that was withdrawn", async () => {
  const { port1, port2 } = new MessageChannel();
  const table = tableOf(ordersFrom(5, 100));
  serveRows(table.rows, port1);
  servePivot(table.pivot, port1);
  const [rows, pivot] = [connectRows<Order>(port2), connectPivot(port2)];
  const changed = vi.fn();
  pivot.subscribe(changed);
  const rowsChanged = vi.fn();
  rows.subscribe(rowsChanged);
  const controller = new AbortController();
  const order = { filters: [], sorts: [], offset: 0, limit: 1 };
  const late = rows.query({ ...order, groupBy: "customer" }, controller.signal);
  controller.abort();
  await expect(late).rejects.toThrow(/abort/i);
  expect((await rows.query(order, signal)).total).toBe(100);
  const measures = [{ key: "id", summary: "count" }] as const;
  expect(await pivot.query({ rows: [], columns: [], measures, filters: [] }, signal)).toEqual([
    { row: [], column: [], values: [100] },
  ]);
  await rows.commit([{ rowId: "o1", key: "amount", value: 1, version: "0" }]);
  expect(changed).toHaveBeenCalledExactlyOnceWith([]);
  expect(rowsChanged).toHaveBeenCalledExactlyOnceWith(["o1"]);
  port1.close();
  port2.close();
});

test("takes the date that a person writes in an empty cell, and keeps the id of a row", async () => {
  const table = createColumnarTable<{ id: string; due: Date | null }>({
    columns: { id: "text", due: "date" },
    rowId: "id",
  });
  table.add([{ id: "a", due: null }]);
  const edit = { rowId: "a", version: "0" };
  expect(
    await table.rows.commit([
      { ...edit, key: "id", value: "b" },
      { ...edit, key: "due", value: "soon" },
      { ...edit, key: "due", value: "2026-05-05" },
    ]),
  ).toEqual([
    { status: "rejected", message: "The id of a row cannot change." },
    { status: "rejected", message: 'A column of type "date" cannot hold "soon".' },
    { status: "saved", version: "1" },
  ]);
  const [row] = await table.rows.get(["a"], signal);
  expect(row!.data).toEqual({ id: "a", due: new Date("2026-05-05") });
  const wrong = { id: ["b"] } as unknown as { id: string[]; due: Date[] };
  expect(() => table.addColumns(wrong)).toThrow("needs every column");
});

test("coded columns read like the values they stand for, also when more rows follow", async () => {
  const columns = { id: "number", city: "text", size: "number" } as const;
  type Row = { id: number; city: string | null; size: number | null };
  const coded = createColumnarTable<Row>({ columns, rowId: "id" });
  const plain = createColumnarTable<Row>({ columns, rowId: "id" });
  const chunks = [
    { cities: ["Oslo", "Pune", null], sizes: [-0, 0.125, null] },
    { cities: ["Lima", "Pune", "Oslo"], sizes: [7, 0, 0.125] },
  ];
  for (const [part, { cities, sizes }] of chunks.entries()) {
    const id = Float64Array.from({ length: 9 }, (_, at) => part * 9 + at);
    const codes = Uint32Array.from(id, (row) => (row * 2) % 3);
    coded.addColumns({
      id,
      city: { entries: cities, codes },
      size: { entries: sizes, codes },
    });
    const read = (entries: readonly unknown[]) => Array.from(codes, (code) => entries[code]);
    plain.addColumns({ id, city: read(cities), size: read(sizes) });
  }
  const edit = { rowId: "4", key: "city", value: "Oslo", version: "0" };
  for (const table of [coded, plain]) await table.rows.commit([edit]);
  const orders: GridOrder[] = [
    { filters: [], sorts: [{ key: "city", direction: "descending" }] },
    { filters: [], sorts: [{ key: "size", direction: "ascending" }], groupBy: "city" },
    { filters: [{ key: "city", operator: "is", values: ["Oslo"] }], sorts: [] },
  ];
  for (const order of orders) {
    const query = { ...order, offset: 0, limit: 50 };
    expect(await coded.rows.query(query, signal)).toEqual(await plain.rows.query(query, signal));
  }
  const zeros = createColumnarTable({ columns: { size: "number" } });
  zeros.addColumns({ size: Float64Array.of(-0, -0) });
  const measures = [{ key: "size", summary: "min" as const }];
  const cells = await zeros.pivot.query({ rows: [], columns: [], filters: [], measures }, signal);
  expect(cells.map(({ values }) => values)).toEqual([[0]]);
  const wrong = { id: [1], city: { entries: ["Oslo"], codes: Uint32Array.of(1) }, size: [1] };
  expect(() => coded.addColumns(wrong)).toThrow("There is no entry for the code 1.");
});

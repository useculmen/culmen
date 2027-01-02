import { expect, onTestFinished, test, vi } from "vitest";
import { customerFields } from "../../../../conformance/src/samples/import.ts";
import { createOffers } from "../bridge/offers.ts";
import { createStagedChanges, type WriteResult } from "../operate/staged.ts";
import { createImportSession, type ImportSessionOptions } from "./index.ts";

type Fields = typeof customerFields;
type Options = ImportSessionOptions<Fields>;

const createOperator = () => {
  const changes = createStagedChanges({
    write: async (writes) => {
      const results: WriteResult[] = [];
      for (const write of writes) results.push((await offers.restore(write))!);
      return results;
    },
  });
  const offers = createOffers({
    onWrite: () => undefined,
    onChange: (change) => changes.record([change]),
  });
  const { signal } = new AbortController();
  return {
    changes,
    offer: offers.offer,
    tools: () => offers.tools({ kind: "agent", id: "helper" }, () => Promise.resolve(), signal),
  };
};

const text = [
  "Name,Mail,Email,Country",
  "Ada,ada@example.com,old1@example.com,Germny",
  "Grace,grace@example.com,old2@example.com,India",
  "Omar,omar@example.com,old3@example.com,Nigera",
  "Secret,secret@example.com,old4@example.com,Hidden",
].join("\n");

const open = async (given: Partial<Options> = {}, content = text) => {
  const onImport = vi.fn<Options["onImport"]>();
  const options: Options = { label: "Customers", fields: customerFields, onImport, ...given };
  const session = createImportSession<Fields>(() => options);
  const operator = createOperator();
  const withdraw = session.offer(operator);
  onTestFinished(withdraw);
  await vi.waitFor(() => expect(operator.tools()).toHaveLength(5));
  await session.choose(new File([content], "customers.csv"));
  const call = (name: string, input: Record<string, unknown> = {}) =>
    operator
      .tools()
      .find((tool) => tool.name === name)!
      .run(input);
  return { session, onImport, operator, call, withdraw };
};

test("offers five actions, and only the import itself is consequential", async () => {
  const { operator, withdraw } = await open();
  expect(operator.tools().map(({ name, effect }) => [name, effect])).toEqual([
    ["readImport", "read"],
    ["matchColumns", "change"],
    ["fixCells", "change"],
    ["skipRows", "change"],
    ["startImport", "consequential"],
  ]);
  withdraw();
  expect(operator.tools()).toEqual([]);
});

test("a noun of several words makes names that an agent can call", async () => {
  const operator = createOperator();
  const session = createImportSession<Fields>(() => ({
    label: "Customers",
    fields: customerFields,
    onImport: () => undefined,
  }));
  onTestFinished(session.offer(operator, { noun: "sales order" }));
  await vi.waitFor(() =>
    expect(operator.tools().map(({ name }) => name)).toEqual([
      "readSalesOrder",
      "matchSalesOrderColumns",
      "fixSalesOrderCells",
      "skipSalesOrderRows",
      "startSalesOrder",
    ]),
  );
});

test("an agent reads three samples of a column at most, whatever it does", async () => {
  const { session, call } = await open();
  await session.next();
  const read = await call("readImport");
  expect(read).toMatchObject({
    ok: true,
    result: {
      step: "fix",
      columns: [
        { column: 1, name: "Name", samples: ["Ada", "Grace", "Omar"], field: "name" },
        { column: 2 },
        { column: 3 },
        { column: 4, samples: ["Germny", "India", "Nigera"] },
      ],
      problems: [{ field: "country", message: "Choose an answer", count: 3, firstRows: [2, 4, 5] }],
    },
  });
  const fixed = await call("fixCells", {
    cells: [
      { row: 5, field: "country", text: "still wrong" },
      { row: 5, field: "name", text: "New" },
    ],
  });
  const moved = await call("matchColumns", { matches: [{ column: 2, field: "email" }] });
  const refused = await call("fixCells", { cells: [{ row: 99, field: "name", text: "x" }] });
  const skipped = await call("skipRows", { rows: [5] });
  const started = await call("startImport");
  const seen = JSON.stringify([
    read,
    fixed,
    moved,
    refused,
    skipped,
    started,
    await call("readImport"),
  ]);
  for (const hidden of ["Secret", "secret@", "old4@", "Hidden"]) expect(seen).not.toContain(hidden);
});

test("cuts a long sample", async () => {
  const { call } = await open({}, `Name,Email\n${"x".repeat(5000)},a@example.com`);
  const { result } = (await call("readImport")) as unknown as {
    result: { columns: { samples: string[] }[] };
  };
  expect(result.columns[0]!.samples[0]).toHaveLength(201);
});

test("a match moves a taken field, and one undo puts both columns back", async () => {
  const { session, operator, call } = await open();
  const matched = () => session.read().columns.map(({ field, by }) => [field, by]);
  const before = matched();
  expect(before[2]).toEqual(["email", "name"]);
  await call("matchColumns", { matches: [{ column: 2, field: "email" }] });
  expect(matched()).toEqual([
    ["name", "name"],
    ["email", "agent"],
    [undefined, undefined],
    ["country", "name"],
  ]);
  await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
  expect(matched()).toEqual(before);
});

test.each([
  ["matchColumns", { matches: [{ column: 9, field: "name" }] }],
  [
    "matchColumns",
    {
      matches: [
        { column: 1, field: "email" },
        { column: 2, field: "email" },
      ],
    },
  ],
  ["matchColumns", { matches: [{ column: 1, field: "other" }] }],
  [
    "fixCells",
    {
      cells: [
        { row: 2, field: "name", text: "x" },
        { row: 99, field: "name", text: "x" },
      ],
    },
  ],
  ["fixCells", { cells: [{ row: 2, field: "phone", text: "x" }] }],
  [
    "fixCells",
    { cells: Array.from({ length: 501 }, () => ({ row: 2, field: "name", text: "x" })) },
  ],
  ["skipRows", { rows: [2, 99] }],
  ["skipRows", {}],
])("%s changes nothing when a part of it is wrong", async (name, input) => {
  const { session, operator, call } = await open();
  await session.next();
  const before = session.read();
  expect(await call(name, input)).toMatchObject({ ok: false });
  expect(session.read()).toBe(before);
  expect(operator.changes.changes()).toEqual([]);
});

test("fixes are one change that waits, and undo gives back what the file or the person wrote", async () => {
  const { session, operator, call } = await open();
  await session.next();
  session.editCell(4, "country", "Niger");
  const answer = await call("fixCells", {
    cells: [
      { row: 2, field: "country", text: "Germany" },
      { row: 4, field: "country", text: "Nigeria" },
      { row: 5, field: "country", text: "Atlantis" },
    ],
  });
  expect(answer).toMatchObject({
    ok: true,
    result: { stillWrong: [{ row: 5, problems: ["Country: Choose an answer"] }] },
  });
  expect(session.read().counts).toMatchObject({ wrong: 1, ready: 3 });
  const [change] = operator.changes.changes();
  expect(change).toMatchObject({ label: "3 cells", status: "open" });
  await operator.changes.undo([change!.id]);
  expect(session.read().counts.wrong).toBe(3);
  expect(
    session
      .read()
      .problems[0]!.values.map(({ text: one }) => one)
      .toSorted(),
  ).toEqual(["Germny", "Hidden", "Niger"]);
});

test("undo of a skip brings back only the rows that this skip took", async () => {
  const { session, operator, call } = await open();
  await session.next();
  session.skipRows([2]);
  await call("skipRows", { everyWrongRow: true });
  expect(session.read().counts).toMatchObject({ skipped: 3, wrong: 0, ready: 1 });
  await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
  expect(session.read().counts).toMatchObject({ skipped: 1, wrong: 2 });
});

test("a change to an old file cannot be undone into the new one", async () => {
  const { session, operator, call } = await open();
  await session.next();
  await call("fixCells", { cells: [{ row: 2, field: "country", text: "Germany" }] });
  await session.choose(new File([text], "again.csv"));
  await session.next();
  const [change] = await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
  expect(change!.problem).toMatchObject({ status: "rejected" });
  expect(session.read().counts.wrong).toBe(3);
});

test("starts only with every required field, no waiting change and no wrong row", async () => {
  const { session, onImport, operator, call } = await open();
  await session.match("Email", null);
  expect(await call("startImport")).toMatchObject({
    ok: false,
    error: "No column is matched to Email, which is required.",
  });
  await call("matchColumns", { matches: [{ column: 2, field: "email" }] });
  expect(await call("startImport")).toMatchObject({
    ok: false,
    error: "The person has not kept or undone your changes yet.",
  });
  await operator.changes.keep(operator.changes.changes().map(({ id }) => id));
  expect(await call("startImport")).toMatchObject({
    ok: false,
    error: "Fix or skip every row with a problem before you import.",
  });
  expect(onImport).not.toHaveBeenCalled();
  session.skipRows("wrong");
  expect(await call("startImport")).toMatchObject({ ok: true, result: { sending: 1 } });
  await vi.waitFor(() => expect(session.read().result?.sent).toBe(1));
  expect(await call("fixCells", { cells: [{ row: 2, field: "name", text: "x" }] })).toMatchObject({
    ok: false,
    error: "The rows are already being sent.",
  });
});

test("without a file an agent can only read that there is none", async () => {
  const { session, call } = await open();
  session.reset();
  expect(await call("readImport")).toMatchObject({
    ok: true,
    result: { file: "idle", columns: [] },
  });
  expect(await call("skipRows", { rows: [2] })).toMatchObject({
    ok: false,
    error: "The person has not chosen a file with rows.",
  });
});

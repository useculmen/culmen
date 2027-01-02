import { afterEach, beforeEach, expect, expectTypeOf, test, vi } from "vitest";
import {
  customerFields,
  importSamples,
  sampleFile,
} from "../../../../conformance/src/samples/import.ts";
import {
  customerSheets,
  spreadsheetFile,
  unsureCustomers,
} from "../../../../conformance/src/samples/spreadsheet.ts";
import { defineFields } from "../form/fields.ts";
import type { GridPage } from "../grid/source.ts";
import { translateGroup } from "../../translate.ts";
import { createJobList } from "../jobs/index.ts";
import {
  createImportSession,
  importRowKeys,
  importTexts,
  type ImportAnswer,
  type ImportContext,
  type ImportRow,
  type ImportSessionOptions,
} from "./index.ts";

type Fields = typeof customerFields;
type Options = ImportSessionOptions<Fields>;

const reportError = vi.fn();

beforeEach(() => vi.stubGlobal("reportError", reportError));

afterEach(() => {
  vi.unstubAllGlobals();
  reportError.mockReset();
});

const open = (given: Partial<Options> = {}) => {
  const onImport = vi.fn<Options["onImport"]>();
  let options: Options = { label: "Customers", fields: customerFields, onImport, ...given };
  const session = createImportSession<Fields>(() => options);
  const disconnect = session.connect();
  return {
    session,
    disconnect,
    onImport,
    follow: (next: Partial<Options>) => {
      options = { ...options, ...next };
      session.follow();
    },
  };
};

const csv = (text: string, name = "file.csv") => new File([text], name);

const people = (count: number) =>
  csv(
    `Name,Email\n${Array.from({ length: count }, (_, at) => `Person ${at + 1},p${at + 1}@example.com`).join("\n")}`,
  );

const fixing = async (given: Partial<Options> = {}, file = people(5)) => {
  const opened = open(given);
  await opened.session.choose(file);
  await opened.session.next();
  expect(opened.session.read().step).toBe("fix");
  return opened;
};

const settled = () => new Promise<void>((resolve) => setTimeout(resolve));

const usedMemory = () => {
  globalThis.gc?.();
  return process.memoryUsage().heapUsed / 1_000_000;
};

const answers = () => {
  const calls: {
    rows: readonly unknown[];
    context: ImportContext;
    done: (answer?: ImportAnswer) => Promise<void>;
    fail: (cause?: unknown) => Promise<void>;
  }[] = [];
  const onImport: Options["onImport"] = (rows, context) => {
    const { promise, resolve, reject } = Promise.withResolvers<ImportAnswer | void>();
    calls.push({
      rows,
      context,
      done: (answer) => (resolve(answer), settled()),
      fail: (cause = new Error("offline")) => (reject(cause), settled()),
    });
    return promise;
  };
  return { calls, onImport };
};

const query = (session: ReturnType<typeof open>["session"], onlyProblems = false) =>
  session.rows().query(
    {
      filters: onlyProblems
        ? [{ key: importRowKeys.problem, operator: "not-empty", values: [] }]
        : [],
      sorts: [],
      offset: 0,
      limit: 100,
    },
    new AbortController().signal,
  ) as Promise<GridPage<ImportRow>>;

test.each(Object.entries(importSamples))(
  "the sample %s ends on its step with its counts",
  async (_, sample) => {
    const { session, onImport } = open();
    await session.choose(sampleFile(sample));
    await session.next();
    const { step, counts } = session.read();
    expect({
      step,
      rows: counts.rows,
      wrong: counts.wrong,
      formulas: counts.formulas,
    }).toEqual({
      step: sample.step,
      rows: sample.rows,
      wrong: sample.wrong,
      formulas: sample.formulas,
    });
    expect(onImport).not.toHaveBeenCalled();
  },
);

test("sends the values as they are meant and keeps leading zeros", async () => {
  const { session, onImport } = open();
  await session.choose(sampleFile(importSamples.clean));
  await session.next();
  await session.start();
  expect(onImport).toHaveBeenCalledOnce();
  expect(onImport.mock.calls[0]![0]).toEqual([
    {
      number: "0012",
      name: "Okafor Foods",
      email: "ada@okafor.example",
      phone: "020 555 0134",
      country: "ng",
      spend: 1200.5,
      joined: "2024-03-09",
    },
    {
      number: "0013",
      name: "Lin Studio",
      email: "grace@lin.example",
      country: "in",
      spend: 900,
      joined: "2025-11-30",
    },
  ]);
  expectTypeOf(onImport.mock.calls[0]![0][0]!).toHaveProperty("name").toEqualTypeOf<string>();
});

test("a German file is read with its own letters, dates and decimals", async () => {
  const { session, onImport } = open();
  await session.choose(sampleFile(importSamples.german));
  expect(session.read().table).toMatchObject({
    encoding: "windows-1252",
    isEncodingGuess: true,
    separator: ";",
  });
  await session.next();
  await session.start();
  expect(onImport.mock.calls[0]![0]).toMatchObject([
    { name: "Bäckerei Groß", spend: 1234.5, joined: "2026-01-13" },
    { name: "Müller GmbH", spend: 1200, joined: "2025-03-02" },
  ]);
});

test("a formula goes out as text without the quote that hid it", async () => {
  const { session, onImport } = open();
  await session.choose(sampleFile(importSamples.formulas));
  await session.next();
  session.skipRows("wrong");
  expect(session.read().counts).toMatchObject({ skipped: 1, wrong: 0, formulas: 4 });
  await session.start();
  expect(onImport.mock.calls[0]![0]).toMatchObject([
    { name: '=HYPERLINK("https://evil.example","Click")', phone: "+1-555-0134", spend: -5 },
    { name: "=1+1", phone: "+49 30 5550", spend: -500 },
  ]);
});

test("a file with no rows stays on the first step, and its one line can be a row", async () => {
  const { session } = open();
  await session.choose(csv("Name,Email"));
  expect(session.read()).toMatchObject({
    step: "file",
    reading: { status: "failed", problem: "This file has no rows." },
    columns: [],
  });
  await session.setHasHeader(false);
  expect(session.read()).toMatchObject({ step: "match", counts: { rows: 1 } });
});

test("a read that failed says why, and another separator or encoding reads the same file", async () => {
  const { session } = open();
  await session.choose(csv('Name;Email\n"Ada";ada@example.com'));
  expect(session.read().step).toBe("match");
  await session.setSeparator(",");
  expect(session.read()).toMatchObject({
    step: "file",
    file: { name: "file.csv" },
    reading: {
      status: "failed",
      problem: expect.stringContaining("quotation mark in row 2") as string,
    },
  });
  await session.setSeparator(";");
  expect(session.read()).toMatchObject({ step: "match", counts: { rows: 1 } });
});

test("a header that looks like data is known by the names of the fields", async () => {
  const fields = defineFields([
    { name: "code", label: "Code", type: "text" },
    { name: "y2024", label: "2024", type: "number" },
  ]);
  const session = createImportSession(() => ({ label: "Years", fields, onImport: vi.fn() }));
  await session.choose(csv("Code,2024\nx,5"));
  expect(session.read().table).toMatchObject({ hasHeader: true, isHeaderGuess: false });
});

test("a file without a header keeps its first row and says that this is a guess", async () => {
  const { session } = open();
  await session.choose(sampleFile(importSamples.noHeader));
  const { table, columns } = session.read();
  expect(table).toMatchObject({ hasHeader: false, isHeaderGuess: true, rowCount: 2 });
  expect(columns.map(({ label, field, by }) => [label, field, by])).toEqual([
    ["Column 1", undefined, undefined],
    ["Column 2", undefined, undefined],
    ["Column 3", "email", "values"],
  ]);
});

test("a required field without a column holds the step and names it", async () => {
  const { session } = open();
  await session.choose(sampleFile(importSamples.missing));
  await session.next();
  expect(session.read()).toMatchObject({
    step: "match",
    attempt: 1,
    alert: "Match a column to Email before you go on.",
    missing: ["Email"],
  });
  await session.match("Contact person", "email");
  expect(session.read()).toMatchObject({ alert: undefined, missing: [] });
  await session.next();
  expect(session.read().step).toBe("fix");
});

test("matching a taken field moves it, and tells the app the whole match", async () => {
  const onMatchChange = vi.fn();
  const { session } = open({ onMatchChange });
  await session.choose(csv("Name,Email,Mail,Note\nAda,old@example.com,new@example.com,x"));
  await session.match("Mail", "email");
  const fieldsOf = () => session.read().columns.map(({ field, by }) => [field, by]);
  expect(fieldsOf()).toEqual([
    ["name", "name"],
    [undefined, undefined],
    ["email", "person"],
    [undefined, undefined],
  ]);
  expect(onMatchChange).toHaveBeenLastCalledWith(
    { Name: "name", Mail: "email" },
    expect.objectContaining({ reason: "match" }),
  );
  await session.match("Name", null);
  expect(onMatchChange.mock.lastCall![0]).toEqual({ Name: "", Mail: "email" });
  onMatchChange.mockImplementationOnce((_, details: { cancel: () => void }) => details.cancel());
  await session.match("Note", "email");
  expect(fieldsOf()).toEqual([
    [undefined, "person"],
    [undefined, undefined],
    ["email", "person"],
    [undefined, undefined],
  ]);
});

test("a new file after Back keeps the person's matches by header over the saved ones", async () => {
  const { session } = open({ savedMatch: { Email: "email", Firm: "name" } });
  await session.choose(csv("Firm,Email,Mail\nAda,old@example.com,new@example.com"));
  expect(session.read().columns.map(({ by }) => by)).toEqual(["saved", "saved", undefined]);
  await session.match("Mail", "email");
  session.back();
  expect(session.read().step).toBe("file");
  await session.choose(csv("Email,Mail,Firm\na@example.com,b@example.com,Ada"));
  expect(session.read().columns.map(({ field }) => field)).toEqual([undefined, "email", "name"]);
});

test("an unclear column is a problem until the person says how it is written", async () => {
  const { session } = open();
  await session.choose(sampleFile(importSamples.unclear));
  const formats = () => session.read().columns.map(({ format }) => format);
  expect(formats()).toEqual([undefined, undefined, { isAmbiguous: true }, { isAmbiguous: true }]);
  await session.next();
  expect(
    session.read().problems.map(({ field, count, message }) => [field, count, message]),
  ).toEqual([
    ["joined", 2, "Day or month first? Choose how dates are written."],
    ["spend", 1, "Decimals or thousands? Choose how decimals are written in this column."],
    ["spend", 1, "Enter a number"],
  ]);
  await session.setFormat("Customer since", { dateOrder: "dmy" });
  await session.setFormat("Yearly spend", { decimal: "." });
  expect(session.read()).toMatchObject({ step: "fix", counts: { wrong: 1, ready: 2 } });
});

test("evidence far down a column settles the unclear dates above it", async () => {
  const rows = Array.from({ length: 5000 }, (_, at) => `P,p${at}@example.com,01/02/2026`);
  const { session, onImport } = open({ batch: 10_000 });
  await session.choose(
    csv(`Name,Email,Joined\n${rows.join("\n")}\nLast,last@example.com,31/12/2025`),
  );
  await session.next();
  expect(session.read().counts.wrong).toBe(0);
  await session.start();
  expect(onImport.mock.calls[0]![0][0]).toMatchObject({ joined: "2026-02-01" });
});

test("a problem names the row of the file, and an edit checks that row again", async () => {
  const { session } = await fixing(
    {},
    csv('Name,Email\n"Ada\nLovelace",ada@example.com\n\n,wrong\nOmar,omar@example.com'),
  );
  expect(session.read().problems).toEqual([
    {
      field: "name",
      label: "Name",
      message: "Enter an answer",
      count: 1,
      rows: [4],
      values: [{ text: "", count: 1 }],
    },
    {
      field: "email",
      label: "Email",
      message: "Enter an email address, like name@example.com",
      count: 1,
      rows: [4],
      values: [{ text: "wrong", count: 1 }],
    },
  ]);
  expect(session.editCell(4, "name", "Grace")).toBe(true);
  expect(session.read().counts).toMatchObject({ ready: 2, wrong: 1 });
  expect(session.editCell(4, "email", "grace@example.com")).toBe(true);
  expect(session.read().counts).toMatchObject({ ready: 3, wrong: 0 });
  expect(session.editCell(3, "name", "x")).toBe(false);
  expect(session.editCell(4, "phone", "x")).toBe(false);
});

test("start waits for every problem, then for a row", async () => {
  const { session, onImport } = await fixing({}, csv("Name,Email\nAda,wrong"));
  await session.start();
  expect(session.read()).toMatchObject({
    step: "fix",
    attempt: 1,
    alert: "Fix or skip every row with a problem before you import.",
  });
  session.skipRows([2]);
  expect(session.read()).toMatchObject({ alert: undefined, counts: { ready: 0, skipped: 1 } });
  await session.start();
  expect(session.read()).toMatchObject({ attempt: 2, alert: "There is no row to import." });
  expect(onImport).not.toHaveBeenCalled();
});

test("a repeated unique value points to its first row and follows edits and skips", async () => {
  const { session } = await fixing(
    {},
    csv("Name,Email\nA,same@example.com\nB,same@example.com\nC,same@example.com\nD,d@example.com"),
  );
  const wrongRows = async () =>
    (await query(session, true)).rows.map(({ data }) => [data.number, data.problems["email"]]);
  expect(await wrongRows()).toEqual([
    [3, "Row 2 has the same value"],
    [4, "Row 2 has the same value"],
  ]);
  expect(session.read().problems).toMatchObject([
    { count: 2, message: "Another row has the same value" },
  ]);
  session.skipRows([2]);
  expect(await wrongRows()).toEqual([[4, "Row 3 has the same value"]]);
  session.skipRows([2], false);
  session.editCell(2, "email", "a@example.com");
  expect(await wrongRows()).toEqual([[4, "Row 3 has the same value"]]);
  session.editCell(5, "email", "a@example.com");
  expect((await wrongRows()).at(-1)).toEqual([5, "Row 2 has the same value"]);
});

test("replace all changes equal cells only, and skipped rows stay as they are", async () => {
  const { session } = await fixing(
    {},
    csv(
      "Name,Email,Country\nA,a@example.com,Germny\nB,b@example.com,Germny\nC,c@example.com,Germny \nD,d@example.com,Germny",
    ),
  );
  expect(session.read().problems[0]!.values).toEqual([
    { text: "Germny", count: 3 },
    { text: "Germny ", count: 1 },
  ]);
  session.skipRows([5]);
  expect(session.replaceAll("country", "Germny", "Germany")).toBe(2);
  expect(session.read().counts).toMatchObject({ wrong: 1, skipped: 1, ready: 2 });
  expect(session.replaceAll("phone", "", "x")).toBe(0);
});

test("a row with more cells than the header is a problem instead of a shifted row", async () => {
  const { session } = open();
  await session.choose(sampleFile(importSamples.ragged));
  await session.next();
  const page = await query(session, true);
  expect(page.rows.map(({ id, data }) => [id, data.problem])).toEqual([
    ["4", expect.stringContaining("more cells than the header")],
  ]);
});

test("the grid's rows can be read, found, filtered and edited with a version", async () => {
  const { session } = await fixing({}, csv("Name,Email\nAda,wrong\nGrace,grace@example.com"));
  const source = session.rows();
  const changed = vi.fn();
  const stop = source.subscribe!(changed);
  const page = await query(session);
  expect(page.total).toBe(2);
  expect(page.rows[0]).toMatchObject({
    id: "2",
    version: "0",
    data: { number: 2, cells: { name: "Ada", email: "wrong" }, isSkipped: false },
  });
  const signal = new AbortController().signal;
  const byName = await source.query(
    {
      filters: [{ key: "name", operator: "contains", values: ["gra"] }],
      sorts: [],
      offset: 0,
      limit: 5,
    },
    signal,
  );
  expect(byName.rows.map(({ id }) => id)).toEqual(["3"]);
  const edit = { rowId: "2", key: "email", value: "ada@example.com", version: "0" };
  expect(await source.commit!([edit])).toEqual([{ status: "saved", version: "1" }]);
  expect(changed).toHaveBeenLastCalledWith(["2"]);
  expect(await source.commit!([{ ...edit, value: "late@example.com" }])).toEqual([
    { status: "conflict", current: "ada@example.com", version: "1" },
  ]);
  expect(await source.commit!([{ ...edit, rowId: "9" }])).toMatchObject([{ status: "rejected" }]);
  expect(await source.get!(["2", "9"], signal)).toMatchObject([{ data: { problem: "" } }]);
  stop();
  session.editCell(3, "name", "x");
  expect(changed).toHaveBeenCalledOnce();
});

test("the app's check runs in batches on rows without a problem, and again after an edit", async () => {
  const check = vi.fn<NonNullable<Options["check"]>>((rows) =>
    rows.flatMap(({ email }, row) =>
      email === "p3@example.com" ? [{ row, field: "email", message: "Already a customer." }] : [],
    ),
  );
  const { session } = await fixing({ check, batch: 2 });
  expect(check.mock.calls.map(([rows]) => rows.length)).toEqual([2, 2, 1]);
  expect(session.read()).toMatchObject({
    checking: { status: "done" },
    counts: { wrong: 1, ready: 4 },
    problems: [{ field: "email", message: "Already a customer.", rows: [4] }],
  });
  session.editCell(4, "email", "new@example.com");
  await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
  expect(check).toHaveBeenCalledTimes(4);
  expect(check.mock.lastCall![0]).toMatchObject([{ email: "new@example.com" }]);
  expect(session.read().counts).toMatchObject({ wrong: 0, ready: 5 });
});

test("an answer about a row that was edited meanwhile is not used", async () => {
  const waits: ((found: { row: number; message: string }[]) => void)[] = [];
  const check: Options["check"] = () => new Promise((resolve) => waits.push(resolve));
  const { session } = open({ check });
  await session.choose(people(2));
  void session.next();
  await vi.waitFor(() => expect(waits).toHaveLength(1));
  session.editCell(2, "name", "New");
  waits[0]!([{ row: 0, message: "Old problem" }]);
  await vi.waitFor(() => expect(waits).toHaveLength(2));
  waits[1]!([]);
  await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
  expect(session.read().counts).toMatchObject({ wrong: 0, ready: 2 });
});

test("rows that could not be checked are never sent, and retry checks them", async () => {
  const cause = new Error("offline");
  const check = vi.fn<NonNullable<Options["check"]>>().mockRejectedValueOnce(cause);
  check.mockRejectedValueOnce(cause).mockResolvedValue([]);
  const { session, onImport } = await fixing({ check });
  expect(session.read().checking.status).toBe("failed");
  await session.start();
  expect(session.read()).toMatchObject({ step: "fix", attempt: 1 });
  expect(onImport).not.toHaveBeenCalled();
  await session.retry();
  expect(session.read().checking.status).toBe("done");
  await session.start();
  expect(onImport).toHaveBeenCalledOnce();
});

test("batches go in order, each once, with the counts the app gave", async () => {
  const onDone = vi.fn();
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, onDone, batch: 2 });
  session.skipRows([3]);
  void session.start();
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  expect(session.read()).toMatchObject({
    step: "result",
    sending: { status: "running", sent: 0, total: 4 },
  });
  expect(session.editCell(2, "name", "x")).toBe(false);
  session.back();
  session.reset();
  expect(session.read().step).toBe("result");
  await calls[0]!.done({ refused: [{ row: 1, message: "Known." }], updated: 1 });
  expect(calls[1]!.context).toMatchObject({ first: 2, total: 4 });
  await calls[1]!.done({ refused: [{ row: 7, message: "Which?" }] });
  expect(calls.map(({ rows }) => rows)).toEqual([
    [
      { name: "Person 1", email: "p1@example.com" },
      { name: "Person 3", email: "p3@example.com" },
    ],
    [
      { name: "Person 4", email: "p4@example.com" },
      { name: "Person 5", email: "p5@example.com" },
    ],
  ]);
  const result = {
    status: "done",
    total: 5,
    sent: 4,
    updated: 1,
    refused: [
      { row: 4, message: "Known." },
      { row: undefined, message: "Which?" },
    ],
    skipped: 1,
    unsent: 0,
    unconfirmed: 0,
  };
  expect(session.read().result).toEqual(result);
  expect(onDone).toHaveBeenCalledExactlyOnceWith(result);
});

test("a failure on batch 3 stops there, and retry sends only what is left", async () => {
  const onDone = vi.fn();
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, onDone, batch: 2 }, people(7));
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await calls[0]!.done();
  await calls[1]!.done();
  await calls[2]!.fail(new DOMException("too slow", "AbortError"));
  expect(session.read()).toMatchObject({
    result: undefined,
    sending: { status: "failed", sent: 4, total: 7, unconfirmed: 2 },
  });
  expect(onDone).not.toHaveBeenCalled();
  expect(calls).toHaveLength(3);
  await session.choose(people(1));
  expect(session.read().sending?.status).toBe("failed");
  void session.retry();
  void session.retry();
  await calls[3]!.done();
  await calls[4]!.done();
  expect(calls).toHaveLength(5);
  expect(calls.map(({ context }) => context.first)).toEqual([0, 2, 4, 4, 6]);
  expect(calls[3]!.rows).toEqual(calls[2]!.rows);
  expect(session.read().result).toMatchObject({ status: "done", sent: 7, unconfirmed: 0 });
});

test("an answer that breaks the contract never sends its batch again", async () => {
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, batch: 3 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await calls[0]!.done({ refused: [null] as never });
  expect(session.read().sending).toMatchObject({ status: "failed", sent: 3, unconfirmed: 0 });
  void session.retry();
  expect(calls[1]!.context.first).toBe(3);
  await calls[1]!.done();
  expect(session.read().result?.sent).toBe(5);
});

test("cancel between batches waits for the batch on its way and sends no more", async () => {
  const onDone = vi.fn();
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, onDone, batch: 2 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  session.cancel();
  expect(calls[0]!.context.signal.aborted).toBe(true);
  expect(session.read().sending).toMatchObject({ status: "running", isCanceling: true });
  await calls[0]!.done();
  expect(calls).toHaveLength(1);
  expect(session.read().result).toMatchObject({
    status: "canceled",
    sent: 2,
    unsent: 3,
    unconfirmed: 0,
  });
  expect(onDone).toHaveBeenCalledOnce();
  await session.retry();
  expect(calls).toHaveLength(1);
});

test("a batch that stops half way after cancel is counted as not confirmed", async () => {
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, batch: 2 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await calls[0]!.done();
  session.cancel();
  await calls[1]!.fail(calls[1]!.context.signal.reason);
  expect(session.read().result).toMatchObject({ sent: 2, unconfirmed: 2, unsent: 1 });
});

test("cancel while reading leaves nothing behind", async () => {
  const { session } = open();
  const file = Object.assign(people(3), {
    stream: () => new ReadableStream({ pull: () => new Promise<void>(() => undefined) }),
  });
  const reading = session.choose(file);
  expect(session.read()).toMatchObject({
    file: { name: "file.csv" },
    reading: { status: "running" },
  });
  session.cancel();
  await reading;
  expect(session.read()).toMatchObject({
    step: "file",
    file: undefined,
    table: undefined,
    reading: { status: "idle" },
  });
  expect(reportError).not.toHaveBeenCalled();
});

test("a second file wins over a slow first one", async () => {
  const { session } = open();
  const first = session.choose(people(20_000));
  const second = session.choose(people(2));
  await Promise.all([first, second]);
  expect(session.read()).toMatchObject({ step: "match", counts: { rows: 2 } });
});

test("unmount while importing aborts and tells nobody afterwards", async () => {
  const onDone = vi.fn();
  const { calls, onImport } = answers();
  const { session, disconnect } = await fixing({ onImport, onDone, batch: 2 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  disconnect();
  expect(calls[0]!.context.signal.aborted).toBe(true);
  await calls[0]!.done();
  expect(calls).toHaveLength(1);
  expect(onDone).not.toHaveBeenCalled();
});

test("unmount while reading or checking stops the work", async () => {
  const signals: AbortSignal[] = [];
  const { session, disconnect } = open({
    check: (_, signal) => {
      signals.push(signal);
      return new Promise(() => undefined);
    },
  });
  await session.choose(people(2));
  void session.next();
  await vi.waitFor(() => expect(signals).toHaveLength(1));
  disconnect();
  expect(signals[0]!.aborted).toBe(true);
  const other = open();
  const reading = other.session.choose(people(50_000));
  other.disconnect();
  await reading;
  expect(other.session.read()).toMatchObject({ step: "file", reading: { status: "idle" } });
});

test("in a job list the import goes on after unmount, shows there and is retried from both", async () => {
  const list = createJobList();
  const onDone = vi.fn();
  const { calls, onImport } = answers();
  const { session, disconnect } = await fixing({ onImport, onDone, list, batch: 2 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  expect(list.read()).toMatchObject([
    {
      title: "Import file.csv",
      status: "running",
      done: 0,
      total: 5,
      unit: "rows",
      leaves: "lost",
      canCancel: true,
    },
  ]);
  await calls[0]!.fail();
  const { id } = list.read()[0]!;
  expect(list.read()).toMatchObject([
    { status: "failed", error: "The import stopped. Rows that were imported are not sent again." },
  ]);
  void session.retry();
  await calls[1]!.done();
  expect(list.read()).toMatchObject([{ id, status: "running", done: 2 }]);
  await calls[2]!.fail();
  list.retry(id);
  expect(session.read().sending?.status).toBe("running");
  disconnect();
  await calls[3]!.done();
  await calls[4]!.done({ refused: [{ row: 0, message: "Known." }] });
  expect(calls.map(({ context }) => context.first)).toEqual([0, 0, 2, 2, 4]);
  expect(list.read()).toMatchObject([
    { id, status: "done", done: 5, description: "5 of 5 rows imported. 1 row refused" },
  ]);
  expect(onDone).toHaveBeenCalledOnce();
});

test("cancel works from the session and from the list, and a dismissed job can still go on", async () => {
  const list = createJobList();
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, list, batch: 2 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await calls[0]!.fail();
  list.clearFinished();
  void session.retry();
  expect(list.read()).toHaveLength(1);
  await calls[1]!.done();
  session.cancel();
  expect(list.read()[0]).toMatchObject({ status: "running", canCancel: false });
  await calls[2]!.done();
  expect(list.read()[0]!.status).toBe("canceled");
  expect(session.read().result).toMatchObject({ status: "canceled", sent: 4 });
});

test("a retry from the list after a reset sends the old rows and leaves the new file alone", async () => {
  const list = createJobList();
  const { calls, onImport } = answers();
  const { session } = await fixing({ onImport, list, batch: 5 });
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  await calls[0]!.fail();
  session.reset();
  await session.choose(csv("Name,Email\nNew,new@example.com"));
  list.retry(list.read()[0]!.id);
  expect(calls[1]!.rows).toEqual(calls[0]!.rows);
  await calls[1]!.done();
  expect(session.read()).toMatchObject({ step: "match", sending: undefined, result: undefined });
});

test("a table that the app read starts at the match and returns there after a reset", async () => {
  const table = { header: ["Name", "Email"], rows: [["Ada", "ada@example.com"], ["", ""], ["Bo"]] };
  const { session, onImport } = open({ table });
  expect(session.read()).toMatchObject({ step: "match", counts: { rows: 2 } });
  session.back();
  expect(session.read().step).toBe("match");
  await session.next();
  expect(session.read().problems).toMatchObject([{ field: "email", rows: [4] }]);
  session.skipRows("wrong");
  await session.start();
  expect(onImport).toHaveBeenCalledOnce();
  session.reset();
  expect(session.read()).toMatchObject({ step: "match", counts: { skipped: 0 } });
  const large = open({ table: { ...table, rows: [["x".repeat(40_000)]] } });
  expect(large.session.read().reading).toMatchObject({ status: "failed" });
});

test("a held step follows the app, never past what the file allows", async () => {
  const onStepChange = vi.fn();
  const { session, follow } = open({ step: "file", onStepChange });
  await session.choose(sampleFile(importSamples.missing));
  expect(onStepChange).toHaveBeenLastCalledWith("match", expect.anything());
  expect(session.read().step).toBe("file");
  follow({ step: "fix" });
  expect(session.read().step).toBe("match");
  await session.match("Contact person", "email");
  follow({ step: "fix" });
  await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
  expect(session.read()).toMatchObject({ step: "fix", counts: { wrong: 2 } });
});

test("a canceled step change stays, and disabled refuses every act", async () => {
  const { session, follow, onImport } = await fixing();
  follow({ onStepChange: (_, details) => details.cancel() });
  session.back();
  expect(session.read().step).toBe("fix");
  follow({ disabled: true });
  await session.start();
  expect(session.editCell(2, "name", "x")).toBe(false);
  await session.choose(people(1));
  expect(session.read()).toMatchObject({ step: "fix", counts: { rows: 5 } });
  expect(onImport).not.toHaveBeenCalled();
});

test("keeps the parts of the state that did not change", async () => {
  const { session } = await fixing({}, csv("Name,Email\nAda,wrong\nBo,bo@example.com"));
  const before = session.read();
  expect(session.read()).toBe(before);
  session.editCell(3, "name", "Bea");
  const after = session.read();
  expect(after.columns).toBe(before.columns);
  expect(after.table).toBe(before.table);
});

test("fields that change drop only the matches that are gone and check again", async () => {
  const { session, follow } = await fixing({}, csv("Name,Email,Phone\nAda,ada@example.com,020"));
  follow({
    fields: customerFields.filter(({ name }) => name !== "phone") as never,
  });
  await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
  expect(session.read().columns.map(({ field }) => field)).toEqual(["name", "email", undefined]);
});

const yesNo = defineFields([{ name: "active", label: "Aktiv", type: "boolean" }]);

const german = translateGroup(importTexts, "de", { "form.yes": "Ja", "form.no": "Nein" });

test("reads yes and no in the language of the person, also when it changes", async () => {
  const onImport = vi.fn();
  let t = translateGroup(importTexts);
  const session = createImportSession(() => ({ label: "Active", fields: yesNo, onImport, t }));
  session.connect();
  await session.choose(csv("Aktiv\nJa\nNein\nyes"));
  await session.next();
  expect(session.read().counts).toMatchObject({ wrong: 2, ready: 1 });
  t = german;
  session.follow();
  await vi.waitFor(() => expect(session.read().counts).toMatchObject({ wrong: 0, ready: 3 }));
  await session.start();
  expect(onImport.mock.lastCall![0]).toEqual([
    { active: true },
    { active: false },
    { active: true },
  ]);
});

const timed = defineFields([{ name: "at", label: "At", type: "date-time" }]);

test("a new time zone reads the times again, but not once the rows are sent", async () => {
  const { calls, onImport } = answers();
  let timeZone: string | undefined;
  const session = createImportSession<typeof timed>(() => ({
    label: "Times",
    fields: timed,
    onImport: onImport as never,
    batch: 1,
    timeZone,
  }));
  session.connect();
  await session.choose(csv("At\n2026-01-02 10:30\n2026-01-03 10:30"));
  await session.next();
  expect(session.read().counts.wrong).toBe(2);
  for (const zone of ["Europe/Berlin", "Asia/Kolkata"]) {
    timeZone = zone;
    session.follow();
    await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
    expect(session.read().counts).toMatchObject({ wrong: 0, ready: 2 });
  }
  void session.start();
  await vi.waitFor(() => expect(calls).toHaveLength(1));
  timeZone = "America/New_York";
  session.follow();
  await calls[0]!.done();
  await calls[1]!.done();
  expect(calls.map(({ rows }) => rows)).toEqual([
    [{ at: "2026-01-02T05:00:00.000Z" }],
    [{ at: "2026-01-03T05:00:00.000Z" }],
  ]);
  expect(session.read()).toMatchObject({ step: "result", result: { sent: 2 } });
});

test("new fields while the columns are looked at do not stop the read", async () => {
  const { session, follow } = open();
  let isFollowed = false;
  session.subscribe(() => {
    const { reading, table } = session.read();
    if (isFollowed || !table || reading.status !== "running") return;
    isFollowed = true;
    follow({ fields: customerFields.filter(({ name }) => name !== "phone") as never });
  });
  const lines = Array.from({ length: 60_000 }, (_, at) => `Ada,a${at}@example.com,01/02/2026`);
  await session.choose(csv(`Name,Email,Joined\n${lines.join("\n")}`));
  expect(isFollowed).toBe(true);
  expect(session.read()).toMatchObject({ step: "match", reading: { status: "done" } });
});

const four = csv("Name,Email\nA,a@example.com\nB,b@example.com\nC,a@example.com\nD,a@example.com");

const toldBy = async (session: ReturnType<typeof open>["session"], act: () => void) => {
  const told = vi.fn();
  const stop = session.rows().subscribe!(told);
  act();
  await vi.waitFor(() => expect(session.read().checking.status).toBe("done"));
  stop();
  return told.mock.calls.map(([ids]: readonly string[][]) => ids!.toSorted());
};

test("a skip tells of the rows it changes, and of the rows that repeat them", async () => {
  const { session } = await fixing({}, four);
  await query(session);
  expect(await toldBy(session, () => session.skipRows([3]))).toEqual([["3"]]);
  expect(await toldBy(session, () => session.skipRows([2]))).toEqual([["2", "4", "5"]]);
  expect(await session.rows().get!(["4", "5"], new AbortController().signal)).toMatchObject([
    { data: { problem: "" } },
    { data: { problem: expect.stringContaining("Row 4") } },
  ]);
  expect(await toldBy(session, () => session.editCell(4, "email", "new@example.com"))).toEqual([
    ["4", "5"],
  ]);
});

test("a check tells of the rows it finds wrong, and a list of wrong rows takes them in", async () => {
  const wrong = new Set<string>();
  const check: Options["check"] = (rows) =>
    rows.flatMap(({ name }, row) => (wrong.has(name) ? [{ row, message: "No." }] : []));
  const { session } = await fixing({ check }, four);
  await query(session);
  wrong.add("B");
  const edit = (text: string) => () => void session.editCell(3, "email", text);
  expect(await toldBy(session, edit("x@example.com"))).toEqual([["3"], ["3"]]);
  wrong.clear();
  await toldBy(session, edit("y@example.com"));
  const before = await query(session, true);
  expect(before.rows.map(({ id }) => id)).toEqual(["4", "5"]);
  wrong.add("B");
  expect(await toldBy(session, edit("z@example.com"))).toEqual([["3"], []]);
  const after = await query(session, true);
  expect(after.rows.map(({ id }) => id)).toEqual(["3", "4", "5"]);
  expect(after.rows[1]).toBe(before.rows[0]);
  expect(await toldBy(session, edit("w@example.com"))).toEqual([["3"], ["3"]]);
});

test("reads the first sheet, says what is hidden, and reads another sheet when it is chosen", async () => {
  const { session, onImport } = open();
  await session.choose(await spreadsheetFile(customerSheets));
  expect(session.read()).toMatchObject({
    step: "match",
    sheets: { names: ["This year", "Last year"], chosen: 0, hidden: 1 },
    table: { rowCount: 2, hiddenRows: 1, hiddenColumns: 0 },
    missing: [],
  });
  expect(session.read().table).not.toHaveProperty("separator");
  await session.setHasHeader(false);
  await session.setSheet(1);
  expect(session.read()).toMatchObject({
    sheets: { chosen: 1 },
    table: { rowCount: 1, hasHeader: true, hiddenRows: 0 },
  });
  await session.setSheet(0);
  await session.next();
  await session.start();
  expect(onImport.mock.calls[0]![0]).toMatchObject([
    { number: "00012", spend: 1200.5, joined: "2024-03-09" },
    { number: "00013", spend: 0.3, joined: "2025-11-30" },
  ]);
});

test("another sheet can be chosen when the first one cannot be read", async () => {
  const { session } = open({ limits: { maxRows: 1 } });
  await session.choose(await spreadsheetFile(customerSheets));
  expect(session.read()).toMatchObject({
    step: "file",
    reading: { status: "failed", code: "rows" },
    sheets: { chosen: 0 },
  });
  await session.setSheet(1);
  expect(session.read()).toMatchObject({ step: "match", table: { rowCount: 1 } });
  await session.choose(csv("Name,Email\nAda,ada@example.com"));
  expect(session.read().sheets).toBeUndefined();
});

test("a cell that the spreadsheet does not answer for is a problem until a person writes it", async () => {
  const { session, onImport } = await fixing({}, await spreadsheetFile(unsureCustomers));
  expect(session.read().counts).toMatchObject({ rows: 3, wrong: 2, ready: 1 });
  expect(session.read().problems.map(({ field, message }) => [field, message])).toEqual([
    ["number", expect.stringContaining("only 15 digits")],
    ["spend", expect.stringContaining("shows an error here")],
    ["spend", expect.stringContaining("holds no result for this formula")],
    ["joined", expect.stringContaining("holds no real date")],
  ]);
  session.editCell(2, "number", "1234567890123456");
  session.editCell(2, "number", "1234567890123450");
  session.editCell(2, "spend", "");
  session.editCell(3, "spend", "900");
  session.editCell(3, "joined", "1900-03-01");
  await vi.waitFor(() => expect(session.read().counts).toMatchObject({ wrong: 0, ready: 3 }));
  await session.start();
  const [first, second] = onImport.mock.calls[0]![0];
  expect(first).toMatchObject({ number: "1234567890123450" });
  expect(first).not.toHaveProperty("spend");
  expect(second).toMatchObject({ spend: 900, joined: "1900-03-01" });
});

const text = (value: string) => `<c t="inlineStr"><is><t>${value}</t></is></c>`;

test("a number cell is never read as thousands, also when texts beside it use a comma", async () => {
  const row = (name: string, spend: string) =>
    `<row>${text(name)}${text(`${name}@example.com`)}${spend}</row>`;
  const file = await spreadsheetFile({
    name: "mixed.xlsx",
    sheets: [
      {
        name: "Mixed",
        rows:
          row("Name", text("Yearly spend")).replace("Name@example.com", "Email") +
          row("a", "<c><v>1.234</v></c>") +
          row("b", text("1.234,50")) +
          row("c", "<c><v>1234.5</v></c>"),
      },
    ],
  });
  const { session, onImport } = await fixing({}, file);
  expect(session.read().columns[2]!.format).toMatchObject({ decimal: ",", isAmbiguous: false });
  await session.start();
  expect(onImport.mock.calls[0]![0].map(({ spend }) => spend)).toEqual([1.234, 1234.5, 1234.5]);
});

const kinds = defineFields([
  { name: "number", label: "Number", type: "number" },
  { name: "text", label: "Text", type: "text" },
]);
const days = defineFields([
  { name: "number", label: "Number", type: "date" },
  { name: "text", label: "Text", type: "text" },
]);

const importedFrom = async (file: File, fields: typeof kinds | typeof days) => {
  const sent: unknown[] = [];
  const session = createImportSession(() => ({
    label: "Kinds",
    fields,
    onImport: (rows) => void sent.push(...rows),
  }));
  await session.choose(file);
  if (session.read().columns[0]!.format?.isAmbiguous)
    await session.setFormat("Number", fields === days ? { dateOrder: "dmy" } : { decimal: "." });
  await session.next();
  await session.start();
  return sent[0];
};

const bothFrom = async (
  value: string,
  format: string | number,
  shown: string,
  fields: typeof kinds | typeof days = kinds,
) => {
  const cell = `<c s="1"><v>${value}</v></c>`;
  const spreadsheet = await spreadsheetFile({
    name: "kinds.xlsx",
    formats: [0, format],
    sheets: [
      { name: "A", rows: `<row>${text("Number")}${text("Text")}</row><row>${cell}${cell}</row>` },
    ],
  });
  const quoted = `"${shown}"`;
  return [
    await importedFrom(spreadsheet, fields),
    await importedFrom(csv(`Number,Text\n${quoted},${quoted}`), fields),
  ];
};

test.each<[kind: string, value: string, format: string | number, shown: string, number: number]>([
  ["percent", "0.15", 9, "15%", 15],
  ["percent with noise", "0.070000000000000007", 9, "7%", 7],
  ["percent with a decimal", "0.155", "0.0%", "15.5%", 15.5],
  ["zeros-only", "12", "00000", "00012", 12],
  ["plain number", "1234.5", 0, "1234.5", 1234.5],
])("a %s cell gives the same from .xlsx and CSV", async (_, value, format, shown, number) => {
  const [spreadsheet, plain] = await bothFrom(value, format, shown);
  expect(spreadsheet).toEqual({ number, text: shown });
  expect(plain).toEqual(spreadsheet);
});

test("a date gives the same from .xlsx and CSV once the person said how the CSV writes it", async () => {
  expect(await bothFrom("45360", "yyyy\\-mm\\-dd", "2024-03-09", days)).toEqual([
    { number: "2024-03-09", text: "2024-03-09" },
    { number: "2024-03-09", text: "2024-03-09" },
  ]);
  expect(await bothFrom("45360", 14, "09/03/2024", days)).toEqual([
    { number: "2024-03-09", text: "2024-03-09" },
    { number: "2024-03-09", text: "09/03/2024" },
  ]);
});

test("a currency gives the same number, and its sign only where the CSV wrote it as text", async () => {
  expect(await bothFrom("1200.5", '"$"#,##0.00', "$1,200.50")).toEqual([
    { number: 1200.5, text: "1200.5" },
    { number: 1200.5, text: "$1,200.50" },
  ]);
});

test("a number that the format rounds is exact from .xlsx, because the CSV lost the rest", async () => {
  expect(await bothFrom("1.005", "0.00", "1.01")).toEqual([
    { number: 1.005, text: "1.005" },
    { number: 1.01, text: "1.01" },
  ]);
  expect(await bothFrom("0.155", 9, "16%")).toMatchObject([{ number: 15.5 }, { number: 16 }]);
});

test("a long number can be kept where the field takes text, and only there", async () => {
  const long = "1234567890123450";
  const row = (name: string) =>
    `<row><c><v>${long}</v></c>${text(name)}${text(`${name}@example.com`)}<c><v>${long}</v></c></row>`;
  const file = await spreadsheetFile({
    name: "long.xlsx",
    sheets: [
      {
        name: "A",
        rows: `<row>${["Customer number", "Name", "Email", "Yearly spend"].map(text).join("")}</row>${row("a")}${row("b")}${row("c")}`,
      },
    ],
  });
  const { session, onImport } = await fixing({}, file);
  const kept = () => session.read().problems.map(({ field, canKeep }) => [field, canKeep ?? false]);
  expect(kept()).toEqual([
    ["number", true],
    ["spend", false],
  ]);
  session.skipRows([4]);
  expect(session.keepNumbers("number")).toBe(2);
  expect(session.keepNumbers("spend")).toBe(2);
  expect(kept()).toEqual([["spend", false]]);
  session.skipRows([4], false);
  session.replaceAll("spend", long, "7");
  expect(session.read().problems.map(({ field, count }) => [field, count])).toEqual([
    ["number", 1],
  ]);
  expect(session.keepNumbers("number")).toBe(1);
  await vi.waitFor(() => expect(session.read().counts).toMatchObject({ wrong: 0, ready: 3 }));
  await session.start();
  expect(onImport.mock.calls[0]![0]).toEqual(
    ["a", "b", "c"].map((name) => expect.objectContaining({ number: long, name, spend: 7 })),
  );
});

const largeRow = (row: number) => [
  String(row).padStart(6, "0"),
  `Ada Okafor ${row}`,
  `ada${row}@example.com`,
  "Lagos",
  `${row % 28 || 28}/02/2024`,
  `"1,${100 + (row % 900)}.50"`,
  "yes",
  "team",
  String(row % 50),
  '"Called, wants a quote"',
];

const largeCsv = (header: readonly string[], count: number) =>
  csv(
    [header, ...Array.from({ length: count }, (_, row) => largeRow(row))]
      .map((cells) => cells.join(","))
      .join("\n"),
  );

const largeSpreadsheet = (isShared: boolean) => (header: readonly string[], count: number) => {
  const known = new Map<string, number>();
  const cell = (value: string, column: number, row: number) => {
    const at = `r="${"ABCDEFGHIJ"[column]}${row}"`;
    if (row > 1 && column === 0) return `<c ${at} s="1"><v>${Number(value)}</v></c>`;
    if (row > 1 && column === 4)
      return `<c ${at} s="2"><v>${45_323 + parseInt(value, 10) - 1}</v></c>`;
    if (row > 1 && column === 5) return `<c ${at}><v>${value.replaceAll(/[",]/g, "")}</v></c>`;
    if (row > 1 && column === 6) return `<c ${at} t="b"><v>1</v></c>`;
    if (row > 1 && column === 8) return `<c ${at}><v>${value}</v></c>`;
    const words = value.replaceAll('"', "");
    if (!isShared) return `<c ${at} t="inlineStr"><is><t>${words}</t></is></c>`;
    const index = known.get(words) ?? known.size;
    known.set(words, index);
    return `<c ${at} t="s"><v>${index}</v></c>`;
  };
  const rows = [header, ...Array.from({ length: count }, (_, row) => largeRow(row))]
    .map(
      (cells, index) =>
        `<row r="${index + 1}" spans="1:10">${cells.map((value, column) => cell(value, column, index + 1)).join("")}</row>`,
    )
    .join("");
  return spreadsheetFile({
    name: "large.xlsx",
    formats: [0, "000000", 14],
    sheets: [{ name: "Large", rows }],
    ...(isShared && {
      strings: Array.from(known.keys(), (words) => `<si><t>${words}</t></si>`).join(""),
    }),
  });
};

test.for([
  ["CSV", largeCsv],
  [".xlsx with shared strings", largeSpreadsheet(true)],
  [".xlsx with inline strings", largeSpreadsheet(false)],
] as const)(
  "reads, matches and checks 100,000 rows of 10 columns of %s without holding the page",
  { timeout: 60_000 },
  async ([, build], { annotate }) => {
    const fields = defineFields([
      { name: "id", label: "Column 0", type: "text", required: true, unique: true },
      { name: "name", label: "Column 1", type: "text", required: true },
      { name: "email", label: "Column 2", type: "email", required: true, unique: true },
      { name: "city", label: "Column 3", type: "text" },
      { name: "since", label: "Column 4", type: "date" },
      { name: "spend", label: "Column 5", type: "number" },
      { name: "active", label: "Column 6", type: "boolean" },
      { name: "plan", label: "Column 7", type: "choice", options: ["free", "team", "business"] },
      { name: "seats", label: "Column 8", type: "integer" },
      { name: "note", label: "Column 9", type: "text" },
    ]);
    const file = await build(
      fields.map(({ label }) => label),
      100_000,
    );
    let sent = 0;
    const session = createImportSession(() => ({
      label: "Large",
      fields,
      onImport: (rows) => {
        sent += rows.length;
      },
    }));
    let longest = 0;
    let last = performance.now();
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener("message", () => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
      port2.postMessage(null);
    });
    port1.start();
    port2.postMessage(null);
    const measure = async (name: string, run: () => Promise<void>) => {
      longest = 0;
      last = performance.now();
      const start = last;
      await run();
      const time = performance.now() - start;
      await annotate(
        `${name}: ${Math.round(time)} ms, longest hold ${Math.round(Math.max(longest, performance.now() - last))} ms`,
      );
    };
    const before = usedMemory();
    await measure("read", () => session.choose(file));
    const after = usedMemory();
    await measure("check", () => session.next());
    await annotate(
      `file ${(file.size / 1_000_000).toFixed(1)} MB, heap +${Math.round(after - before)} MB read, +${Math.round(usedMemory() - before)} MB checked`,
    );
    expect(session.read()).toMatchObject({
      step: "fix",
      counts: { rows: 100_000, wrong: 0, ready: 100_000 },
    });
    await measure("send", () => session.start());
    port1.close();
    expect(sent).toBe(100_000);
  },
);

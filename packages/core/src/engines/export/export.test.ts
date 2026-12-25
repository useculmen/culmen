import { expect, test, vi } from "vitest";
import {
  createExportRun,
  exportValueOf,
  guardFormula,
  writeExport,
  type ExportColumn,
  type ExportRow,
  type ExportRun,
  type ExportTable,
  type ExportValue,
} from "./index.ts";

const columns: ExportColumn[] = [
  { key: "id", header: "Order" },
  { key: "amount", header: "Amount" },
];

async function* pagesOf(...pages: readonly (readonly ExportRow[])[]) {
  yield* pages;
}

const rowsOf = (count: number, from = 0): ExportRow[] =>
  Array.from({ length: count }, (_, at) => ({ cells: [`A-${from + at}`, from + at] }));

const tableOf = (...pages: readonly (readonly ExportRow[])[]): ExportTable => ({
  name: "Orders",
  columns,
  total: null,
  pages: () => pagesOf(...pages),
});

const failing = (cause: unknown): ExportTable => ({
  ...tableOf(),
  pages: async function* () {
    yield rowsOf(3);
    throw cause;
  },
});

const row = {};

const fileNameOf = async (name: string) => {
  const result = await writeExport({ ...tableOf(), name }, { format: "csv" });
  return result.status === "done" && result.fileName;
};

const exportValue = ({ cents }: { cents: number }) => cents / 100;

test.each(["=", "+", "-", "@", "\t", "\r", "\n", "＝", "＋", "－", "＠"])(
  "guards text that starts with %j",
  (start) => {
    expect(guardFormula(`${start}1+1`)).toBe(`'${start}1+1`);
    expect(guardFormula(`1${start}1`)).toBe(`1${start}1`);
  },
);

test.each<[unknown, ExportValue]>([
  [undefined, null],
  [null, null],
  [Number.NaN, null],
  [Number.POSITIVE_INFINITY, null],
  [new Date(Number.NaN), null],
  [-12.5, -12.5],
  [false, false],
  [12n, 12],
  [-123_456_789_012_345n, -123_456_789_012_345],
  [1_234_567_890_123_456n, "1234567890123456"],
  [["Late", "Gift"], "Late, Gift"],
])("reads %s as a value for a file", (value, expected) => {
  expect(exportValueOf({}, value, row)).toEqual(expected);
});

test("reads the day, the label of a choice and the value of the column's own function", () => {
  const day = { type: "date" } as const;
  expect(exportValueOf(day, "2026-03-05", row)).toEqual(new Date("2026-03-05"));
  expect(exportValueOf(day, "2026-03-05T23:30:00Z", row)).toEqual(new Date("2026-03-05"));
  expect(exportValueOf(day, "2026-02-31", row)).toBe("2026-02-31");
  const options = [{ value: "open", label: "Open" }, "Closed"];
  expect(exportValueOf({ options }, "open", row)).toBe("Open");
  expect(exportValueOf({ options }, "Closed", row)).toBe("Closed");
  expect(exportValueOf({ options, type: "text" }, "open", row)).toBe("open");
  expect(exportValueOf({ exportValue }, "€12.50", { cents: 1250 })).toBe(12.5);
  expect(exportValueOf({ exportValue }, "none", { cents: Number.NaN })).toBeNull();
  const own = { ...day, exportValue: () => "2026-03-01" };
  expect(exportValueOf(own, "March", row)).toEqual(new Date("2026-03-01"));
});

test("names the file after the table without the characters a file name cannot hold", async () => {
  expect(await fileNameOf("Orders: 2026/03")).toBe("Orders 2026 03.csv");
  expect(await fileNameOf("../..")).toBe("export.csv");
});

test("writes no file over the limit, whether the total is known or not", async () => {
  const pages = vi.fn<ExportTable["pages"]>(() => pagesOf());
  expect(await writeExport({ ...tableOf(), total: 100_001, pages }, { format: "csv" })).toEqual({
    status: "failed",
    reason: "too-many",
    rows: 100_001,
    limit: 100_000,
  });
  expect(pages).not.toHaveBeenCalled();
  const unknown = tableOf([{ kind: "group", cells: ["Open"] }, ...rowsOf(2)], rowsOf(1, 2));
  expect(await writeExport(unknown, { format: "csv", limit: 2 })).toEqual({
    status: "failed",
    reason: "too-many",
    rows: 3,
    limit: 2,
  });
  expect(await writeExport(unknown, { format: "csv", limit: 3 })).toMatchObject({
    status: "done",
    rows: 3,
  });
});

test("stops after the page that tells a total over the limit", async () => {
  let total: number | null = null;
  const read = vi.fn<() => void>();
  const table: ExportTable = {
    ...tableOf(),
    get total() {
      return total;
    },
    pages: async function* () {
      for (const from of [0, 2, 4]) {
        read();
        total = 6;
        yield rowsOf(2, from);
      }
    },
  };
  expect(await writeExport(table, { format: "csv", limit: 5 })).toEqual({
    status: "failed",
    reason: "too-many",
    rows: 6,
    limit: 5,
  });
  expect(read).toHaveBeenCalledOnce();
});

test("a run passes on a total that the first page tells", async () => {
  let total: number | null = null;
  const seen: ExportRun[] = [];
  const run = createExportRun((state) => seen.push(state));
  run.start(
    {
      ...tableOf(),
      get total() {
        return total;
      },
      pages: async function* () {
        total = 2;
        yield rowsOf(2);
      },
    },
    { format: "csv" },
  );
  await ended(run);
  expect(seen.map((state) => state.total)).toEqual([null, 2, 2]);
});

test("does not ask for more rows than a sheet holds", async () => {
  const table = { ...tableOf(), total: 1_048_576 };
  const options = { format: "xlsx", limit: 2_000_000 } as const;
  expect(await writeExport(table, options)).toMatchObject({ limit: 1_048_575, rows: 1_048_576 });
});

test.each(["csv", "xlsx"] as const)(
  "stops at the next page of a canceled %s file",
  async (format) => {
    const asked = new AbortController();
    const read: number[] = [];
    const closed = vi.fn<() => void>();
    const table: ExportTable = {
      ...tableOf(),
      pages: async function* (signal) {
        expect(signal).toBe(asked.signal);
        try {
          for (const page of [1, 2, 3]) {
            read.push(page);
            yield rowsOf(3);
          }
        } finally {
          closed();
        }
      },
    };
    const onProgress = () => asked.abort();
    expect(await writeExport(table, { format, signal: asked.signal, onProgress })).toEqual({
      status: "canceled",
    });
    expect(read.length).toBeLessThanOrEqual(2);
    expect(closed).toHaveBeenCalledOnce();
  },
);

test("reports a page that could not be read", async () => {
  const cause = new Error("The server did not answer.");
  expect(await writeExport(failing(cause), { format: "xlsx" })).toEqual({
    status: "failed",
    reason: "read",
    cause,
  });
});

test("lets other work run inside one long page", async () => {
  let turns = 0;
  let isWriting = true;
  const count = () => {
    turns += 1;
    if (isWriting) setImmediate(count);
  };
  await import("./xlsx.ts");
  setImmediate(count);
  await writeExport(tableOf(rowsOf(60_000)), { format: "xlsx" });
  isWriting = false;
  expect(turns).toBeGreaterThan(5);
});

const ended = async (run: ReturnType<typeof createExportRun>): Promise<ExportRun> => {
  await vi.waitFor(() => expect(run.state().status).not.toBe("running"));
  return run.state();
};

test("a run counts the rows and ends with the file", async () => {
  const seen: ExportRun[] = [];
  const run = createExportRun((state) => seen.push(state));
  expect(run.state()).toEqual({ status: "idle", done: 0, total: null });
  run.start({ ...tableOf(rowsOf(2), rowsOf(1)), total: 3 }, { format: "csv" });
  expect(await ended(run)).toMatchObject({ status: "done", done: 3, result: { rows: 3 } });
  expect(seen.map(({ status, done }) => [status, done])).toEqual([
    ["running", 0],
    ["running", 2],
    ["running", 3],
    ["done", 3],
  ]);
});

test("a run says why it failed", async () => {
  const run = createExportRun(() => {});
  run.start(failing("offline"), { format: "csv" });
  expect(await ended(run)).toMatchObject({
    status: "failed",
    done: 3,
    result: { reason: "read", cause: "offline" },
  });
});

test("a canceled run ends at once, also while a page never comes", async () => {
  const run = createExportRun(() => {});
  let signal: AbortSignal | undefined;
  const pages: ExportTable["pages"] = async function* (given) {
    signal = given;
    yield rowsOf(2);
    await new Promise(() => {});
  };
  run.cancel();
  expect(run.state().status).toBe("idle");
  run.start({ ...tableOf(), pages }, { format: "csv" });
  await vi.waitFor(() => expect(run.state().done).toBe(2));
  run.cancel();
  expect(run.state()).toMatchObject({ status: "canceled", result: { status: "canceled" } });
  expect(signal?.aborted).toBe(true);
});

test("a second start takes the place of the first", async () => {
  const seen: ExportRun[] = [];
  const run = createExportRun((state) => seen.push(state));
  run.start({ ...tableOf(rowsOf(5)), name: "First" }, { format: "csv" });
  run.start({ ...tableOf(rowsOf(1)), name: "Second" }, { format: "csv" });
  expect(await ended(run)).toMatchObject({ result: { fileName: "Second.csv", rows: 1 } });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(seen.filter(({ status }) => status !== "running")).toHaveLength(1);
});

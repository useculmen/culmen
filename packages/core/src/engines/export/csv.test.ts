import { expect, test } from "vitest";
import { writeExport, type ExportColumn, type ExportRow } from "./index.ts";

const csvOf = async (columns: readonly ExportColumn[], rows: readonly ExportRow[]) => {
  const table = {
    name: "Orders",
    columns,
    total: rows.length,
    pages: async function* () {
      yield rows;
    },
  };
  const result = await writeExport(table, { format: "csv" });
  if (result.status !== "done") throw new Error(result.status);
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(await result.file.arrayBuffer());
};

const text = { key: "text", header: "Text" };
const other = { key: "other", header: "Other" };

test("an empty table is a byte order mark and the header", async () => {
  expect(await csvOf([text, { key: "due", header: "=Due, by" }], [])).toBe(
    '\uFEFFText,"\'=Due, by"\r\n',
  );
});

test("writes each kind of value", async () => {
  const day = { key: "day", header: "Day", type: "date" } as const;
  const date = new Date("2026-03-05T09:30:00Z");
  const cells = [
    [date, date],
    [null, -4.5],
    [null, Number.NaN],
    [new Date(Number.NaN), Number.NEGATIVE_INFINITY],
    [null, true],
    [null],
  ];
  expect(
    await csvOf(
      [day, other],
      cells.map((row) => ({ cells: row })),
    ),
  ).toBe(
    "\uFEFFDay,Other\r\n2026-03-05,2026-03-05T09:30:00.000Z\r\n,-4.5\r\n,\r\n,\r\n,true\r\n,\r\n",
  );
});

test.each([
  ["a,b", '"a,b"'],
  ["a;=cmd", '"a;=cmd"'],
  ["a\t=cmd", '"a\t=cmd"'],
  ['say "yes"', '"say ""yes"""'],
  ["two\nlines", '"two\nlines"'],
  ["two\rlines", '"two\rlines"'],
  [" outer", '" outer"'],
  ["outer ", '"outer "'],
  ["in side", "in side"],
  ["-5", "'-5"],
  ['=A1,"b"', '"\'=A1,""b"""'],
  ["lone \uD83D", "lone \uFFFD"],
  ["🎁", "🎁"],
])("writes %j", async (value, expected) => {
  expect(await csvOf([other, text], [{ cells: [1, value] }])).toBe(
    `\uFEFFOther,Text\r\n1,${expected}\r\n`,
  );
});

test("a row with one empty cell is not an empty line", async () => {
  expect(await csvOf([text], [{ cells: [null] }])).toBe('\uFEFFText\r\n""\r\n');
});

test("holds the records only, without group rows and totals", async () => {
  const rows: ExportRow[] = [
    { kind: "group", cells: ["Open"] },
    { level: 2, cells: ["A-1"] },
    { kind: "total", cells: ["Total"] },
  ];
  expect(await csvOf([text], rows)).toBe("\uFEFFText\r\nA-1\r\n");
});

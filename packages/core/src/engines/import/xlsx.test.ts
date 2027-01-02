import { expect, test, vi } from "vitest";
import {
  customerSheets,
  sheetXml,
  spreadsheetFile,
  type SheetSample,
  type SpreadsheetSample,
} from "../../../../conformance/src/samples/spreadsheet.ts";
import { createZip, readStoredText, XmlError, zipText } from "../zip/index.ts";
import { createCellReader, createFormatGuess } from "./cell.ts";
import {
  ImportReadError,
  readFileTable,
  type ImportField,
  type ImportSheets,
  type ReadFileOptions,
} from "./index.ts";
import { readIsoDate, readNumber } from "./xlsx-values.ts";
import { attributesOf } from "./xml-scan.ts";

const fileOf = (
  rows: string,
  {
    before,
    after,
    ...sample
  }: Partial<SpreadsheetSample> & Pick<SheetSample, "before" | "after"> = {},
) =>
  spreadsheetFile({
    name: "file.xlsx",
    sheets: [{ name: "One", rows, ...(before && { before }), ...(after && { after }) }],
    ...sample,
  });

const read = async (
  rows: string,
  sample: Parameters<typeof fileOf>[1] = {},
  options: ReadFileOptions = {},
) => readFileTable(await fileOf(rows, sample), { hasHeader: false, ...options });

const problemOf = async (reading: Promise<unknown>) => {
  const cause = await reading.then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(cause).toBeInstanceOf(ImportReadError);
  return cause as ImportReadError;
};

const text = (value: string) => `<c t="inlineStr"><is><t>${value}</t></is></c>`;

const cellOf = async (cell: string, sample: Parameters<typeof fileOf>[1] = {}) => {
  const { rows, notes } = await read(`<row r="1">${cell}</row>`, sample);
  const problem = notes!.problemAt(1, 0);
  return [rows[0]?.[0], ...(problem ? [problem.message.split(".").at(-1)] : [])];
};

const numberAs = (value: string, format: number | string = 0, is1904 = false) =>
  cellOf(`<c s="0"><v>${value}</v></c>`, { formats: [format], is1904 });

test("reads each kind of cell as text", async () => {
  const strings =
    '<si><t>Plain &amp; simple</t></si><si><r><t>Rich </t></r><r><rPr><b/></rPr><t xml:space="preserve">text </t></r><rPh sb="0" eb="1"><t>spoken</t></rPh><phoneticPr fontId="1"/></si><si><t>line_x000D_&#10;_x005F_x0041_</t></si><si/>';
  const { rows, columnCount, numbers } = await read(
    `<row r="2"><c r="A2" t="s"><v>0</v></c><c r="B2" t="s"><v>1</v></c><c r="C2" t="s"><v>2</v></c><c r="D2" t="s"><v>3</v></c><c r="E2" t="b"><v>1</v></c><c r="F2" t="b"><v>0</v></c><c r="G2" t="str"><f>A1&amp;"x"</f><v>made</v></c><c r="H2"><f>1+1</f><v>2</v></c><c r="I2" t="inlineStr"><is><r><t>in</t></r><r><t>line</t></r><rPh sb="0" eb="1"><t>no</t></rPh></is></c></row>`,
    { strings },
  );
  expect(rows).toEqual([
    ["Plain & simple", "Rich text ", "line\r\n_x0041_", "", "TRUE", "FALSE", "made", "2", "inline"],
  ]);
  expect({ columnCount, numbers }).toEqual({ columnCount: 9, numbers: [2] });
});

test("keeps the places of sparse cells and rows, and leaves out blank ones", async () => {
  const table = await read(
    `<row r="2"><c r="B2" t="str"><v>b</v></c><c r="D2" t="str"><v>d</v></c></row><row r="3"/><row r="4"><c r="A4" s="0"/><c r="B4" t="str"><v> </v></c></row><row r="9"><c t="str"><v>a</v></c><c r="C9" t="str"><v>c</v></c><c t="str"><v>next</v></c></row><row><c t="str"><v>after</v></c></row>`,
  );
  expect(table.rows).toEqual([["", "b", "", "d"], ["a", "", "c", "next"], ["after"]]);
  expect(table.numbers).toEqual([2, 9, 10]);
});

const cellsOf = (line: readonly string[]) =>
  line
    .map((value) => (/^[1-9][\d.]*$/.test(value) ? `<c><v>${value}</v></c>` : text(value)))
    .join("");

test("gives the same table as the CSV of the same sheet", async () => {
  const lines = [
    ["Name", "Amount", ""],
    ["Ada", "1.5", "note"],
    ["0012", "7"],
  ];
  const csv = await readFileTable(new Blob([lines.map((line) => line.join(",")).join("\n")]));
  const { notes, hiddenRows, hiddenColumns, ...table } = await readFileTable(
    await fileOf(lines.map((line) => `<row>${cellsOf(line)}</row>`).join("")),
  );
  expect({ ...table, encoding: "utf-8", isEncodingGuess: false, separator: "," }).toEqual(csv);
  expect({ hiddenRows, hiddenColumns }).toEqual({ hiddenRows: 0, hiddenColumns: 0 });
  expect(notes!.isNumber(2, 1)).toBe(true);
  expect(notes!.isNumber(2, 2)).toBe(false);
  expect(notes!.isNumber(3, 1)).toBe(false);
});

test.each([
  ["1234.5", ["1234.5"]],
  ["-0.10", ["-0.1"]],
  ["-0", ["0"]],
  ["1E-5", ["0.00001"]],
  ["1.25e+3", ["1250"]],
  ["0.30000000000000004", ["0.3"]],
  ["1.1000000000000001", ["1.1"]],
  ["0.33333333333333331", ["0.333333333333333"]],
  ["123456789012345", ["123456789012345"]],
  ["1234567890123450", ["1234567890123450", "rounded"]],
  ["1.23456789012345E+19", ["12345678901234500000", "rounded"]],
  ["999999999999999.9", ["1000000000000000", "rounded"]],
  ["1e999999", ["1e999999", "error"]],
  ["NaN", ["NaN", "error"]],
])("the number %s keeps its value, not its display", async (value, wanted) => {
  expect(await numberAs(value, "0.00")).toEqual(wanted);
});

test.each([
  ["12", "00000", ["00012"]],
  ["-12", "00000", ["-00012"]],
  ["123456", "00000", ["123456"]],
  ["12.5", "00000", ["12.5"]],
  ["12", "0", ["12"]],
  ["123456789", "00000-0000", ["123456789"]],
  ["12345678", "00000-0000", ["012345678"]],
  ["1234567", "000\\-00\\-0000", ["001234567"]],
  ["12", "00000;@", ["00012"]],
  ["12", "00000_)", ["00012"]],
  ["12", '"ID-"00000', ["00012"]],
  ["12", "[$-409]00000* ", ["00012"]],
  ["12", "0-0,", ["12"]],
  ["0.15", 9, ["15%"]],
  ["0.070000000000000007", 9, ["7%"]],
  ["0.155", 10, ["15.5%"]],
  ["-0.0025", "0.00%;[Red]-0.00%", ["-0.25%"]],
  ["1", "0%", ["100%"]],
  ["12.34", "0%", ["1234%"]],
  ["0", "0%", ["0%"]],
  ["1E-3", "0.0%", ["0.1%"]],
  ["0.15", '0.00"%"', ["0.15"]],
  ["0.15", "0.00\\%", ["0.15"]],
  ["1200", '#,##0.00\\ "days"', ["1200"]],
  ["1200", "[Red]General", ["1200"]],
  ["1200", "0.00E+00", ["1200"]],
  ["1200", '_-[$€-407]* #,##0.00_-;"d"', ["1200"]],
])("%s shown as %s", async (value, format, wanted) => {
  expect(await numberAs(value, format)).toEqual(wanted);
});

test.each<[value: string, format: number | string, wanted: readonly string[]]>([
  ["1", 14, ["1900-01-01"]],
  ["59", 14, ["1900-02-28"]],
  ["60", 14, ["60", "noDate"]],
  ["61", 14, ["1900-03-01"]],
  ["45360", 14, ["2024-03-09"]],
  ["2958465", 14, ["9999-12-31"]],
  ["2958466", 14, ["2958466", "noDate"]],
  ["0", 14, ["0", "noDate"]],
  ["-1", 14, ["-1", "noDate"]],
  ["45360.75", 14, ["2024-03-09"]],
  ["45360.75", 22, ["2024-03-09T18:00:00"]],
  ["45360", 22, ["2024-03-09T00:00:00"]],
  ["45360.999999999993", 22, ["2024-03-10T00:00:00"]],
  ["0.39583333333333331", 20, ["09:30:00"]],
  ["45360.5", "h:mm", ["12:00:00"]],
  ["0.0000057870370370370367", "mm:ss.0", ["00:00:00.500"]],
  ["1.5", 46, ["36:00:00"]],
  ["1.5", "[mm]:ss", ["36:00:00"]],
  ["45360", "[$-409]d\\-mmm\\-yy;@", ["2024-03-09"]],
  ["45360.25", 'yyyy"-"mm"-"dd hh:mm AM/PM', ["2024-03-09T06:00:00"]],
  ["45360", "mmmm yyyy", ["2024-03-09"]],
  ["0.25", 34, ["06:00:00"]],
  ["45360", 34, ["2024-03-09"]],
])("the serial number %s shown as %s", async (value, format, wanted) => {
  expect(await numberAs(value, format)).toEqual(wanted);
});

test("counts from 1904 when the workbook does", async () => {
  expect(await numberAs("0", 14, true)).toEqual(["1904-01-01"]);
  expect(await numberAs("43898", 14, true)).toEqual(["2024-03-09"]);
  expect(await numberAs("60", 14, true)).toEqual(["1904-03-01"]);
  expect(await numberAs("2957004", 14, true)).toEqual(["2957004", "noDate"]);
});

const dateOf = (value: string, format = 14) =>
  cellOf(`<c t="d" s="0"><v>${value}</v></c>`, { formats: [format] });

test("takes a date that is written as text in the file format", async () => {
  expect(await dateOf("2024-03-09T00:00:00")).toEqual(["2024-03-09"]);
  expect(await dateOf("2024-03-09T10:30:00", 22)).toEqual(["2024-03-09T10:30:00"]);
  expect(await dateOf("9 March")).toEqual(["9 March", "noDate"]);
  expect(await dateOf("2024-02-29")).toEqual(["2024-02-29"]);
  expect(await dateOf("2024-02-30")).toEqual(["2024-02-30", "noDate"]);
  expect(await dateOf("2023-02-29T10:00:00", 22)).toEqual(["2023-02-29T10:00:00", "noDate"]);
  expect(await dateOf("25:00", 20)).toEqual(["25:00", "noDate"]);
});

test.each([
  ['<c t="e"><v>#N/A</v></c>', ["#N/A", "error"]],
  ['<c t="str"><v>#N/A</v></c>', ["#N/A"]],
  ["<c><f>SUM(B1)</f></c>", ["", "formula"]],
  ["<c><f>SUM(B1)</f><v></v></c>", ["", "formula"]],
  ['<c t="str"><f>""</f><v></v></c>', [undefined]],
  ["<c><f>SUM(B1)</f><v>3</v></c>", ["3"]],
  ["<c><f>SUM(B1)</f><v>0</v></c>", ["0"]],
  ['<c t="b"><v>TRUE</v></c>', ["TRUE"]],
  ['<c t="b"><v>false</v></c>', ["FALSE"]],
  ['<c t="b"><v>0</v></c>', ["FALSE"]],
  ['<c t="b"><v>2</v></c>', ["2", "error"]],
])("%s", async (cell, wanted) => {
  expect(await cellOf(cell)).toEqual(wanted);
});

const placed = (at: string) => `<c r="${at}" t="str"><v>${at}</v></c>`;

const placedRow = (row: number, columns: string) =>
  `<row r="${row}">${Array.from(columns, (column) => placed(`${column}${row}`)).join("")}</row>`;

test("a merged cell has its value only in the first place", async () => {
  const { rows, numbers, columnCount } = await read(
    placedRow(1, "ABC") + placedRow(2, "AB") + placedRow(3, "ABC") + placedRow(4, "BC"),
    {
      after: '<mergeCells count="2"><mergeCell ref="A1:B2"/><mergeCell ref="B3:C4"/></mergeCells>',
    },
  );
  expect(rows).toEqual([
    ["A1", "", "C1"],
    ["A3", "B3"],
  ]);
  expect({ numbers, columnCount }).toEqual({ numbers: [1, 3], columnCount: 3 });
});

test("reads hidden rows and columns too, and counts them", async () => {
  const table = await read(
    `<row r="1">${text("a")}${text("b")}</row><row r="2" hidden="1">${text("c")}</row><row r="3" hidden="1"/>`,
    { before: '<cols><col min="2" max="16384" hidden="1"/></cols>' },
  );
  expect(table).toMatchObject({ rows: [["a", "b"], ["c"]], hiddenRows: 1, hiddenColumns: 1 });
});

test("starts with the first visible sheet and reads the one that is chosen", async () => {
  const file = await spreadsheetFile({
    ...customerSheets,
    sheets: [customerSheets.sheets[2]!, ...customerSheets.sheets.slice(0, 2)],
  });
  const onSheets = vi.fn<(sheets: ImportSheets) => void>();
  expect((await readFileTable(file, { onSheets })).rows).toHaveLength(2);
  expect(onSheets).toHaveBeenLastCalledWith({
    names: ["This year", "Last year"],
    chosen: 0,
    hidden: 1,
  });
  expect((await readFileTable(file, { onSheets, sheet: 1 })).rows).toEqual([
    ["00009", "Haddad & Sons", "omar@haddad.example", "Germany", "800", "2023-03-10"],
  ]);
  expect(onSheets.mock.lastCall![0].chosen).toBe(1);
});

test("reads prefixed names, other quotes, comments, CDATA and UTF-16", async () => {
  const xml = `<?xml version='1.0' encoding='UTF-16'?><!-- <c> --><x:worksheet xmlns:x='urn:x'><x:sheetData><x:row r='1' spans='1:2'><x:c r='A1' t='inlineStr' note='a > b'><x:is><x:t><![CDATA[<b> & 1]]></x:t></x:is></x:c></x:row></x:sheetData></x:worksheet>`;
  const units = Uint16Array.from(`\uFEFF${xml}`, (one) => one.charCodeAt(0));
  const parts = await Promise.all(
    Object.entries({
      "_rels/.rels":
        '<Relationships><Relationship Id="a" Type="http://purl.oclc.org/ooxml/officeDocument/relationships/officeDocument" Target="/book.xml"/></Relationships>',
      "book.xml":
        '<workbook xmlns:r="urn:r"><sheets><sheet name="A" sheetId="7" r:id="b"/></sheets></workbook>',
      "_rels/book.xml.rels":
        '<Relationships><Relationship Id="b" Type="urn:x/worksheet" Target="my%20sheet.xml"/></Relationships>',
    }).map(([name, part]) => zipText(name, part)),
  );
  const { crc32, deflateRawSync } = await import("node:zlib");
  const bytes = new Uint8Array(units.buffer);
  const sheet = {
    name: "my sheet.xml",
    size: bytes.length,
    checksum: crc32(bytes),
    compressed: new Blob([deflateRawSync(bytes)]),
  };
  const { rows } = await readFileTable(new Blob([createZip([...parts, sheet])]));
  expect(rows).toEqual([]);
  const whole = await readFileTable(new Blob([createZip([...parts, sheet])]), { hasHeader: false });
  expect(whole.rows).toEqual([["<b> & 1"]]);
});

const secret = "secret@example.com";

test.each<[string, string]>([
  ["an unknown entity", sheetXml({ rows: `<row>${text(`${secret}&y;`)}</row>` })],
  ["a tag that is never closed", `<worksheet><sheetData><row>${text(secret)}`],
  [
    "tags in the wrong order",
    `<worksheet><sheetData><row>${text(secret)}</sheetData></row></worksheet>`,
  ],
  ["a tag in a tag", `<worksheet><sheetData><row <c>${secret}</c></row></sheetData></worksheet>`],
  ["deep nesting", `<worksheet>${"<a>".repeat(200_000)}${"</a>".repeat(200_000)}</worksheet>`],
  ["an endless tag", `<worksheet ${"a".repeat(2_000_000)}`],
  ["two roots", `${sheetXml({ rows: "" })}<worksheet/>`],
  ["another root", "<html><body/></html>"],
  ["nothing", ""],
  ["a row that comes twice", sheetXml({ rows: '<row r="2"/><row r="2"/>' })],
  ["a cell in another row", sheetXml({ rows: '<row r="1"><c r="A2"><v>1</v></c></row>' })],
  [
    "a cell that comes twice",
    sheetXml({ rows: '<row><c r="A1"><v>1</v></c><c r="A1"><v>2</v></c></row>' }),
  ],
  ["a cell with two values", sheetXml({ rows: "<row><c><v>1</v><v>2</v></c></row>" })],
  ["a row past the end", sheetXml({ rows: '<row r="1048577"><c><v>1</v></c></row>' })],
  ["a column past the end", sheetXml({ rows: '<row><c r="XFE1"><v>1</v></c></row>' })],
  ["a string that is not there", sheetXml({ rows: '<row><c t="s"><v>5</v></c></row>' })],
  ["a style that is not there", sheetXml({ rows: '<row><c s="5"><v>1</v></c></row>' })],
  ["an unknown kind of cell", sheetXml({ rows: '<row><c t="x"><v>1</v></c></row>' })],
  [
    "merged cells in one place",
    sheetXml({
      rows: "<row><c><v>1</v></c><c><v>2</v></c></row>",
      after: `<mergeCells>${'<mergeCell ref="A1:B1"/>'.repeat(500)}</mergeCells>`,
    }),
  ],
])("refuses %s without repeating what it holds", async (_, xml) => {
  const file = await fileOf("", { replace: { "xl/worksheets/sheet1.xml": xml } });
  const cause = await problemOf(readFileTable(file));
  expect(cause.problem).toEqual({ code: "broken" });
  expect(JSON.stringify([cause.message, String(cause.cause)])).not.toContain("secret");
});

const line = (cells: string) => `<row>${cells}</row>`;

test.each([
  [
    "a document type",
    `<!DOCTYPE x [<!ENTITY y SYSTEM "file:///etc/passwd">]>${sheetXml({ rows: "" })}`,
  ],
  [
    "a document type late in the file",
    `<!--${"x".repeat(65_529)}--><!DOCTYPE x>${sheetXml({ rows: "" })}`,
  ],
  ["another encoding", '<?xml version="1.0" encoding="ISO-8859-1"?><worksheet/>'],
])("asks to save a file with %s again, and does not call it damaged", async (_, xml) => {
  const file = await fileOf("", { replace: { "xl/worksheets/sheet1.xml": xml } });
  const cause = await problemOf(readFileTable(file));
  expect(cause.problem).toEqual({ code: "unusual" });
  expect(cause.message).toMatch(/save it again as \.xlsx or CSV/);
  expect(cause.message).not.toContain("damaged");
});

test("asks to save a zip64 file again", async () => {
  const view = new DataView(await (await fileOf("")).arrayBuffer());
  view.setUint32(view.byteLength - 6, 0xff_ff_ff_ff, true);
  expect((await problemOf(readFileTable(new Blob([view])))).problem).toEqual({ code: "unusual" });
});

test("does not trust a result of 0 when the workbook was never calculated", async () => {
  const uncalculated = { isUncalculated: true };
  expect(await cellOf("<c><f>SUM(B1)</f><v>0</v></c>", uncalculated)).toEqual(["0", "formula"]);
  expect(await cellOf("<c><f>SUM(B1)</f><v>3</v></c>", uncalculated)).toEqual(["3"]);
  expect(await cellOf("<c><v>0</v></c>", uncalculated)).toEqual(["0"]);
});

const quickly = async (work: () => Promise<unknown>) => {
  const start = performance.now();
  await work();
  expect(performance.now() - start).toBeLessThan(3000);
};

const zeros = (count: number) => `1${"0".repeat(count)}1`;

test("a number of endless zeros is a problem at once", async () => {
  await quickly(async () => {
    expect((await problemOf(read(`<row><c><v>${zeros(260_000)}</v></c></row>`))).problem).toEqual({
      code: "cell",
      limit: 32_767,
      found: 260_002,
      row: 1,
    });
  });
  await quickly(async () => {
    const cell = `<c><v>0.${zeros(32_000)}</v></c>`;
    const { rows, notes } = await read(`<row>${cell.repeat(100)}</row>`);
    expect(rows[0]).toHaveLength(100);
    expect(notes!.problemAt(1, 99)?.message).toBe("dataImport.problem.error");
  });
  expect(await numberAs(`1${"0".repeat(300)}`)).toEqual([`1${"0".repeat(300)}`, "rounded"]);
});

test("a format code over the 255 characters of the file format is refused", async () => {
  expect(await numberAs("12", "0".repeat(255))).toEqual(["12".padStart(255, "0")]);
  await quickly(async () => {
    const reading = numberAs("12", "[".repeat(200_000));
    expect((await problemOf(reading)).problem).toEqual({ code: "broken" });
  });
});

const tried = (work: (value: string) => unknown) => (value: string) => {
  try {
    work(value);
  } catch (cause) {
    expect(cause).toBeInstanceOf(XmlError);
  }
};

test("a text of any shape is read in time that grows with its length", () => {
  const parts = [
    "0",
    "1",
    " ",
    ",",
    "(",
    "[",
    '"',
    "&",
    "_x",
    "a@",
    "a.",
    "1 ",
    "1,000",
    " 0:00",
    "T0:00:00.0",
    "USD ",
    "=",
    'a="b" ',
    "\r",
    "é",
  ];
  const texts = parts.flatMap((part) =>
    ["", "1", "-", "$", "2024-01-02 1:00", "a@"].flatMap((start) =>
      ["", "x", "1"].map((end) => start + part.repeat(32_000 / part.length) + end),
    ),
  );
  const fields = [
    ...(["text", "email", "url", "number", "integer", "date", "date-time", "boolean"] as const).map(
      (type) => ({ name: type, label: type, type }),
    ),
    { name: "choice", label: "Choice", type: "choice", options: ["a", "b"] },
    { name: "choices", label: "Choices", type: "choices", options: ["a", "b"] },
  ] as const satisfies readonly ImportField[];
  const readers: ((value: string) => unknown)[] = [
    ...fields.map((field) => createCellReader(field, { timeZone: "UTC" })),
    ...fields.map((field) => createFormatGuess(field).add),
    (value) => readNumber(value),
    (value) => readIsoDate(value, "day"),
    tried(attributesOf),
    tried(readStoredText),
  ];
  for (const reader of readers)
    for (const value of texts) {
      const start = performance.now();
      reader(value);
      expect(performance.now() - start).toBeLessThan(500);
    }
}, 30_000);

test("more problems than a person could fix end the read with a reason", async () => {
  const cell = '<c t="e"><v>#N/A</v></c>';
  const rows = `<row>${cell.repeat(200)}</row>`.repeat(5001);
  const cause = await problemOf(read(rows));
  expect(cause.problem).toEqual({ code: "problems", limit: 1_000_000 });
  expect(cause.message).toContain("more than 1,000,000 cells");
}, 30_000);

const merged = (ref: string) => ({ after: `<mergeCells><mergeCell ref="${ref}"/></mergeCells>` });

test("counts the rows without those that are covered, also past the limit", async () => {
  const limits = { maxRows: 3 };
  const rows = `<row>${text("a")}</row>`.repeat(10);
  const over = await problemOf(read(rows, merged("A7:A10"), { limits }));
  expect(over.problem).toEqual({ code: "rows", limit: 3, found: 7 });
  const pairs = `<row>${text("a")}${text("b")}</row>`.repeat(10);
  for (const [ref, found] of [
    ["A7:A10", 10],
    ["A5:B10", 5],
    ["B2:B10", 10],
  ] as const)
    expect((await problemOf(read(pairs, merged(ref), { limits }))).problem).toMatchObject({
      found,
    });
  const under = await problemOf(read(rows, merged("A1:A8"), { limits }));
  expect(under.problem).toEqual({ code: "unusual" });
  expect((await read(rows, merged("A2:A10"), { limits: { maxRows: 10 } })).numbers).toEqual([1, 2]);
});

const links = (own: string) =>
  `<Relationships>${own}<Relationship Id="t" Type="x/theme" Target="theme%zz.xml"/></Relationships>`;

test("reads past parts that are odd and do no harm", async () => {
  const sheet = sheetXml({ rows: `<row>${text("a")}</row>` });
  const file = await fileOf("", {
    replace: {
      "xl/worksheets/sheet1.xml": undefined,
      "xl/work%20sheets/sheet1.xml": sheet,
      "xl/_rels/workbook.xml.rels": links(
        '<Relationship Id="rId1" Type="x/worksheet" Target="work%20sheets/sheet1.xml"/><Relationship Id="s" Type="x/sharedStrings" Target="gone.xml"/><Relationship Id="y" Type="x/styles" Target="gone.xml"/>',
      ),
    },
  });
  expect((await readFileTable(file, { hasHeader: false })).rows).toEqual([["a"]]);
  const { numbers } = await read(
    '<row><c r="A5"><v>1</v></c><c r="B5"><v>2</v></c></row><row><c><v>3</v></c></row>',
  );
  expect(numbers).toEqual([5, 6]);
});

test("a missing part that a cell needs still ends the read", async () => {
  const gone = { "xl/sharedStrings.xml": undefined, "xl/styles.xml": undefined };
  for (const cell of ['<c t="s"><v>0</v></c>', '<c s="1"><v>1</v></c>'])
    expect(
      (
        await problemOf(
          read(`<row>${cell}</row>`, { strings: "", formats: [0, 14], replace: gone }),
        )
      ).problem,
    ).toEqual({ code: "broken" });
});

const withSheets = (count: number) =>
  spreadsheetFile({
    name: "many.xlsx",
    sheets: Array.from({ length: count }, (_, at) => ({ name: `Sheet ${at}`, rows: "" })),
  });

test("offers 1,000 sheets at most", async () => {
  const onSheets = vi.fn<(sheets: ImportSheets) => void>();
  await readFileTable(await withSheets(1000), { onSheets });
  expect(onSheets.mock.lastCall![0].names).toHaveLength(1000);
  expect((await problemOf(readFileTable(await withSheets(1001)))).problem).toEqual({
    code: "unusual",
  });
});

const inUtf16 = (value: string) =>
  new File([Uint16Array.from(`\uFEFF${value}`, (one) => one.charCodeAt(0))], "report.xls");

test("reads UTF-16 text that has the name of a spreadsheet", async () => {
  expect(await readFileTable(inUtf16("Name\tCity\nAda\tLagos"))).toMatchObject({
    rows: [["Ada", "Lagos"]],
    encoding: "utf-16le",
  });
  expect((await problemOf(readFileTable(inUtf16("<html>")))).problem).toEqual({ code: "noSheet" });
});

test("holds the limits of an import", async () => {
  const limits = { maxRows: 3, maxColumns: 2, maxCellLength: 5 };
  const ok = line(text("a")).repeat(3);
  expect((await read(ok, {}, { limits })).rows).toHaveLength(3);
  const refused = async (rows: string, sample = {}) =>
    (await problemOf(read(rows, sample, { limits }))).problem;
  expect(await refused(ok.repeat(3))).toEqual({ code: "rows", limit: 3, found: 9 });
  expect(await refused(ok + line('<c r="C4"><v>1</v></c>'))).toEqual({
    code: "columns",
    limit: 2,
    found: 3,
    row: 4,
  });
  const long = { code: "cell", limit: 5, found: 6, row: 1 };
  expect(await refused(line(text("abcdef")))).toEqual(long);
  expect(
    await refused(line('<c t="s"><v>0</v></c>'), { strings: "<si><t>abcdef</t></si>" }),
  ).toEqual(long);
  expect(
    await refused(line('<c t="s"><v>0</v></c>'), { strings: `<si><t>${"x".repeat(900)}</t></si>` }),
  ).toEqual({ ...long, found: 900 });
  expect(await refused(line(text("x".repeat(900))))).toEqual({ ...long, found: 900 });
});

test("takes 32,767 characters in a cell and refuses 40,000", async () => {
  const { rows } = await read(`<row>${text("x".repeat(32_767))}</row>`);
  expect(rows[0]![0]).toHaveLength(32_767);
  const cause = await problemOf(read(`<row>${text("x".repeat(40_000))}</row>`));
  expect(cause.message).toBe("A cell in row 1 has 40,000 characters. The most is 32,767.");
});

test("a bomb and a file over the limit are refused", async () => {
  const bomb = await fileOf(`<row>${text("0".repeat(3_000_000))}</row>`);
  expect(bomb.size).toBeLessThan(10_000);
  const cause = await problemOf(readFileTable(bomb, { limits: { maxFileSize: 200_000 } }));
  expect(cause.problem).toEqual({ code: "unpacked", limit: 2_000_000 });
  expect(cause.message).toContain("holds more than 2 MB once it is unpacked");
  expect(
    (await problemOf(readFileTable(bomb, { limits: { maxFileSize: 1000 } }))).problem,
  ).toMatchObject({ code: "size", limit: 1000 });
});

test("reads thousands of shared strings, each used many times", async () => {
  const strings = Array.from({ length: 50_000 }, (_, at) => `<si><t>Text ${at}</t></si>`).join("");
  const rows = Array.from(
    { length: 50_000 },
    (_, at) => `<row><c t="s"><v>${49_999 - at}</v></c><c t="s"><v>7</v></c></row>`,
  ).join("");
  const table = await read(rows, { strings });
  expect(table.rows).toHaveLength(50_000);
  expect(table.rows[0]).toEqual(["Text 49999", "Text 7"]);
  expect(table.rows.at(-1)).toEqual(["Text 0", "Text 7"]);
});

const compound = (name: string) => {
  const bytes = new DataView(new ArrayBuffer(2048));
  bytes.setUint32(0, 0xd0_cf_11_e0);
  bytes.setUint16(30, 9, true);
  bytes.setUint32(48, 1, true);
  for (const [at, letter] of [...name].entries())
    bytes.setUint16(1024 + at * 2, letter.charCodeAt(0), true);
  return bytes;
};

const zipOf = async (parts: Record<string, string>) =>
  createZip(await Promise.all(Object.entries(parts).map(([name, part]) => zipText(name, part))));

test.each<[string, string, () => BlobPart | Promise<BlobPart>, string]>([
  ["an old spreadsheet", "a.xls", () => compound("Workbook"), "spreadsheet"],
  ["a file with a password", "a.xlsx", () => compound("EncryptedPackage"), "password"],
  [
    "an old start and nothing more",
    "a.xls",
    () => new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]),
    "spreadsheet",
  ],
  [
    "an open document",
    "a.ods",
    () => zipOf({ mimetype: "application/vnd.oasis.opendocument.spreadsheet", "content.xml": "" }),
    "spreadsheet",
  ],
  ["another zip file", "a.xlsx", () => zipOf({ "photo.txt": "x" }), "noSheet"],
  [
    "a text document",
    "a.xlsx",
    () =>
      zipOf({
        "_rels/.rels":
          '<Relationships><Relationship Id="a" Type="x/officeDocument" Target="word/document.xml"/></Relationships>',
        "word/document.xml": "<document/>",
      }),
    "noSheet",
  ],
  [
    "a binary workbook",
    "a.xlsb",
    () =>
      zipOf({
        "_rels/.rels":
          '<Relationships><Relationship Id="a" Type="x/officeDocument" Target="xl/workbook.bin"/></Relationships>',
      }),
    "spreadsheet",
  ],
  ["a web page", "report.xls", () => "\n<html><table>", "noSheet"],
  ["a PDF", "report.xlsx", () => "%PDF-1.7", "noSheet"],
  [
    "a file that ends too early",
    "a.xlsx",
    () => new Uint8Array([0x50, 0x4b, 3, 4, 0, 0]),
    "broken",
  ],
])("says what to do with %s", async (_, name, content, code) => {
  const cause = await problemOf(readFileTable(new File([await content()], name)));
  expect(cause.problem).toEqual({ code });
  expect(cause.message).toMatch(/then choose the (?:new )?file/);
});

test("reads a CSV file that has the name of a spreadsheet", async () => {
  const table = await readFileTable(new File(["Name\nAda"], "people.xlsx"));
  expect(table).toMatchObject({ header: ["Name"], rows: [["Ada"]], separator: "," });
});

test("a workbook with only hidden sheets has nothing to read", async () => {
  const file = await fileOf("", { sheets: [{ name: "A", rows: "", state: "veryHidden" }] });
  expect((await problemOf(readFileTable(file))).problem).toEqual({ code: "noSheet" });
});

test("reading can be canceled, and its progress ends at the whole", async () => {
  const rows = `<row>${text("a")}</row>`.repeat(20_000);
  const file = await fileOf(rows);
  const onProgress = vi.fn<(progress: { done: number; total: number }) => void>();
  await readFileTable(file, { onProgress });
  const { done, total } = onProgress.mock.lastCall![0];
  expect(done).toBe(total);
  expect(onProgress.mock.calls.every(([one]) => one.done <= one.total)).toBe(true);
  const controller = new AbortController();
  const reading = readFileTable(file, {
    signal: controller.signal,
    onSheets: () => controller.abort(),
  });
  await expect(reading).rejects.toMatchObject({ name: "AbortError" });
});

import { expect, test } from "vitest";
import { openZip } from "../zip/index.ts";
import {
  writeExport,
  type ExportColumn,
  type ExportRow,
  type ExportTable,
  type ExportValue,
} from "./index.ts";

const tableOf = (
  columns: readonly ExportColumn[],
  rows: readonly ExportRow[],
  name = "Orders",
): ExportTable => ({
  name,
  columns,
  total: rows.length,
  pages: async function* () {
    yield rows;
  },
});

const write = async (table: ExportTable) => {
  const result = await writeExport(table, { format: "xlsx" });
  if (result.status !== "done") throw new Error(result.status);
  return result;
};

const open = async (table: ExportTable) => {
  const { file, cutCells } = await write(table);
  const texts = await openZip(file);
  const parts = new Map<string, Document>();
  for (const [name, text] of texts) {
    const part = new DOMParser().parseFromString(await text(), "application/xml");
    expect(part.querySelector("parsererror")).toBeNull();
    parts.set(name, part);
  }
  const sheet = parts.get("xl/worksheets/sheet1.xml")!;
  const formats = [...parts.get("xl/styles.xml")!.querySelectorAll("cellXfs > xf")];
  const cell = (reference: string) => {
    const found = sheet.querySelector(`c[r="${reference}"]`);
    if (!found) return null;
    const style = formats[Number(found.getAttribute("s") ?? 0)]!;
    return {
      type: found.getAttribute("t"),
      value: found.textContent,
      format: Number(style.getAttribute("numFmtId")),
      isBold: style.getAttribute("fontId") === "1",
      align: style.querySelector("alignment")?.getAttribute("horizontal") ?? null,
    };
  };
  return { parts, sheet, cell, cutCells };
};

const column = { key: "value", header: "Value" };

const valueOf = async (value: ExportValue, type?: "date") => {
  const { cell } = await open(
    tableOf([{ ...column, ...(type && { type }) }], [{ cells: [value] }]),
  );
  return cell("A2");
};

const general = { format: 0, isBold: false, align: null };

test("holds six parts, each found through its relationship and its content type", async () => {
  const { parts } = await open(tableOf([column], []));
  expect([...parts.keys()]).toEqual([
    "[Content_Types].xml",
    "_rels/.rels",
    "xl/workbook.xml",
    "xl/_rels/workbook.xml.rels",
    "xl/styles.xml",
    "xl/worksheets/sheet1.xml",
  ]);
  const targets = (name: string) =>
    [...parts.get(name)!.querySelectorAll("Relationship")].map((link) =>
      link.getAttribute("Target"),
    );
  expect(targets("_rels/.rels")).toEqual(["xl/workbook.xml"]);
  expect(targets("xl/_rels/workbook.xml.rels")).toEqual(["worksheets/sheet1.xml", "styles.xml"]);
  const typed = [...parts.get("[Content_Types].xml")!.querySelectorAll("Override")];
  expect(typed.map((part) => part.getAttribute("PartName")!.slice(1)).toSorted()).toEqual(
    [...parts.keys()].filter((name) => /^xl\/[^_]/.test(name)).toSorted(),
  );
});

test("an empty table has a bold header that stays in view", async () => {
  const { sheet, cell } = await open(tableOf([column, { ...column, align: "end" }], []));
  expect(cell("A1")).toEqual({ ...general, type: "inlineStr", value: "Value", isBold: true });
  expect(cell("B1")).toMatchObject({ align: "right", isBold: true });
  expect(sheet.querySelector("pane")!.getAttribute("state")).toBe("frozen");
  expect(sheet.querySelector("dimension")!.getAttribute("ref")).toBe("A1:B1");
  expect([...sheet.documentElement.children].map(({ localName }) => localName)).toEqual([
    "sheetPr",
    "dimension",
    "sheetViews",
    "sheetFormatPr",
    "cols",
    "sheetData",
  ]);
});

test.each<[string, ExportValue, string | null, string]>([
  ["a negative number", -1234.5, null, "-1234.5"],
  ["a boolean", true, "b", "1"],
  ["a formula as text", "=1+1", "inlineStr", "=1+1"],
  ["outer space and lines", ' "a", <b>\r\nc ', "inlineStr", ' "a", <b>\nc '],
  ["an emoji", "🎁", "inlineStr", "🎁"],
  ["text without a lone surrogate", "a\uD83Db\u0001", "inlineStr", "ab"],
  ["text that looks like an escape", "_x0041_", "inlineStr", "_x005F_x0041_"],
])("writes %s", async (_, value, type, expected) => {
  expect(await valueOf(value)).toEqual({ ...general, type, value: expected });
});

test("asks to keep the space around a text", async () => {
  const { sheet } = await open(tableOf([column], [{ cells: ["a b"] }, { cells: ["a "] }]));
  const kept = [...sheet.querySelectorAll("t")].map((text) => text.getAttribute("xml:space"));
  expect(kept).toEqual([null, null, "preserve"]);
});

test.each([null, "", Number.NaN, Number.POSITIVE_INFINITY, new Date(Number.NaN)])(
  "leaves the cell of %s out",
  async (value) => {
    expect(await valueOf(value)).toBeNull();
  },
);

test("writes a day by UTC and a time by the clock of the person", async () => {
  const day = (text: string) => valueOf(new Date(text), "date");
  expect(await day("2026-03-05")).toMatchObject({ type: null, value: "46086", format: 14 });
  expect(await day("1900-02-28")).toMatchObject({ value: "59" });
  expect(await day("1900-03-01")).toMatchObject({ value: "61" });
  expect(await day("9999-12-31")).toMatchObject({ value: "2958465" });
  expect(await day("1899-12-31")).toMatchObject({ type: "inlineStr", value: "1899-12-31" });
  const noon = await valueOf(new Date(2026, 6, 5, 12));
  expect(noon).toMatchObject({ type: null, value: "46208.5", format: 22 });
});

test("cuts text at the length Excel allows and counts the cells", async () => {
  const long = "a".repeat(32_766);
  const rows = [`${long}🎁`, "b".repeat(40_000), "c".repeat(32_767)];
  const { cell, cutCells } = await open(
    tableOf(
      [column],
      rows.map((text) => ({ cells: [text] })),
    ),
  );
  expect(cell("A2")!.value).toBe(long);
  expect(cell("A3")!.value).toHaveLength(32_767);
  expect(cell("A4")!.value).toHaveLength(32_767);
  expect(cutCells).toBe(2);
});

test("folds the rows of a group and the rows under a row", async () => {
  const rows: ExportRow[] = [
    { cells: ["Alone"] },
    { kind: "group", cells: ["Open"] },
    { cells: ["A-1"] },
    { cells: ["A-1.1"], level: 2 },
    { cells: ["Deep"], level: 12 },
    { kind: "group", cells: ["Closed"] },
    { cells: ["A-2"] },
    { kind: "total", cells: ["Total"] },
  ];
  const { sheet, cell } = await open(tableOf([column], rows));
  const levels = [...sheet.querySelectorAll("row")].map((row) => row.getAttribute("outlineLevel"));
  expect(levels).toEqual([null, null, null, "1", "2", "7", null, "1", null]);
  expect(sheet.querySelector("sheetFormatPr")!.getAttribute("outlineLevelRow")).toBe("7");
  expect(sheet.querySelector("outlinePr")!.getAttribute("summaryBelow")).toBe("0");
  expect(["A3", "A4", "A9"].map((at) => cell(at)!.isBold)).toEqual([true, false, true]);
});

test("takes the widths of the table, and makes a column wide enough for its dates", async () => {
  const columns = [{ ...column, width: 14 }, { ...column, width: 2 }, column];
  const cells = ["a".repeat(60), new Date(), "a".repeat(20)];
  const { sheet } = await open(tableOf(columns, [{ cells }]));
  const widths = [...sheet.querySelectorAll("col")].map((col) => Number(col.getAttribute("width")));
  expect(widths).toEqual([32, 18, 22]);
});

test("names columns past Z", async () => {
  const columns = Array.from({ length: 703 }, (_, at) => ({ key: `${at}`, header: `${at}` }));
  const { cell } = await open(tableOf(columns, []));
  expect(["Z1", "AA1", "ZZ1", "AAA1"].map((at) => cell(at)?.value)).toEqual([
    "25",
    "26",
    "701",
    "702",
  ]);
});

test.each([
  ["Orders [2026/03]: *all*?", "Orders 2026 03 all"],
  ["'Quoted'", "Quoted"],
  ["R&D", "R&D"],
  ["A name that is far too long for one sheet", "A name that is far too long for"],
  ["///", "Sheet1"],
  ["History", "History 1"],
])("names the sheet of %j", async (name, expected) => {
  const { parts } = await open(tableOf([column], [], name));
  expect(parts.get("xl/workbook.xml")!.querySelector("sheet")!.getAttribute("name")).toBe(expected);
});

test("the same rows give the same bytes, also in two exports at once", async () => {
  const rows = Array.from({ length: 1500 }, (_, at) => ({ cells: [`A-${at}`] }));
  const others = rows.map(() => ({ cells: ["other"] }));
  const files = await Promise.all([
    write(tableOf([column], rows)),
    write(tableOf([column], others)),
    write(tableOf([column], rows)),
  ]);
  const [first, other, again] = await Promise.all(files.map(({ file }) => file.bytes()));
  expect(again).toEqual(first);
  expect(other).not.toEqual(first);
});

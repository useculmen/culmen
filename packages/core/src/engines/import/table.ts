import { formatNumber } from "../../format.ts";
import { dataImportMessages } from "../../messages/data-import.ts";
import { translateGroup, type TranslateGroup } from "../../translate.ts";
import type { CellProblem } from "./texts.ts";

export interface ImportLimits {
  maxFileSize?: number;
  maxRows?: number;
  maxColumns?: number;
  maxCellLength?: number;
}

export const importLimits = {
  maxFileSize: 20_000_000,
  maxRows: 100_000,
  maxColumns: 200,
  maxCellLength: 32_767,
} as const satisfies Required<ImportLimits>;

export const importEncodings = [
  "utf-8",
  "utf-16le",
  "utf-16be",
  "windows-1252",
  "windows-1250",
  "windows-1251",
  "macintosh",
  "shift_jis",
  "gb18030",
  "big5",
  "euc-kr",
] as const;

export type ImportEncoding = (typeof importEncodings)[number];

export type ReadProblem =
  | { code: "size" | "rows"; limit: number; found: number }
  | { code: "columns" | "cell"; limit: number; found: number; row: number }
  | { code: "openQuote" | "brokenQuote"; row: number }
  | { code: "unpacked" | "problems"; limit: number }
  | {
      code:
        | "encoding"
        | "binary"
        | "spreadsheet"
        | "noSheet"
        | "password"
        | "broken"
        | "unusual"
        | "unreadable";
    };

export const inMegabytes = (
  bytes: number,
  locale: string | undefined,
  round: (value: number) => number,
) => formatNumber(round(bytes / 100_000) / 10, { unit: "megabyte" }, locale);

export const describeReadProblem = (
  problem: ReadProblem,
  t: TranslateGroup<typeof dataImportMessages>,
  locale?: string,
): string => {
  switch (problem.code) {
    case "size":
      return t("dataImport.read.size", {
        found: inMegabytes(problem.found, locale, Math.ceil),
        limit: inMegabytes(problem.limit, locale, Math.floor),
      });
    case "unpacked":
      return t("dataImport.read.unpacked", {
        limit: inMegabytes(problem.limit, locale, Math.floor),
      });
    case "problems":
      return t("dataImport.read.problems", problem);
    case "rows":
      return t("dataImport.read.rows", problem);
    case "columns":
    case "cell":
      return t(`dataImport.read.${problem.code}`, problem);
    case "openQuote":
    case "brokenQuote":
      return t(`dataImport.read.${problem.code}`, problem);
    default:
      return t(`dataImport.read.${problem.code}`);
  }
};

export class ImportReadError extends Error {
  readonly problem: ReadProblem;

  constructor(problem: ReadProblem, options?: ErrorOptions) {
    super(describeReadProblem(problem, translateGroup(dataImportMessages)), options);
    this.name = "ImportReadError";
    this.problem = problem;
  }
}

export interface CellNotes {
  readonly isNumber: (row: number, column: number) => boolean;
  readonly problemAt: (row: number, column: number) => CellProblem | undefined;
}

export interface ReadTable {
  readonly header: readonly string[];
  readonly headerNumber: number;
  readonly rows: readonly (readonly string[])[];
  readonly numbers: readonly number[];
  readonly columnCount: number;
  readonly hasHeader: boolean;
  readonly isHeaderGuess: boolean;
  readonly encoding?: ImportEncoding;
  readonly isEncodingGuess?: boolean;
  readonly separator?: string;
  readonly notes?: CellNotes;
  readonly hiddenRows?: number;
  readonly hiddenColumns?: number;
}

const dataCell = /^(?:[-+(]?\s*\p{Sc}?\s*\d[\d.,/:\s-]*%?\)?|[^\s@]+@[^\s@]+|https?:\/\/\S+)$/iu;

const longestDataCell = 300;

export const looksLikeData = (cells: readonly string[]): boolean =>
  cells.some((cell) => cell.length <= longestDataCell && dataCell.test(cell.trim()));

export const checkRowCount = ({ rows }: Pick<ReadTable, "rows">, maxRows: number): void => {
  if (rows.length > maxRows)
    throw new ImportReadError({ code: "rows", limit: maxRows, found: rows.length });
};

export const withHeader = (table: ReadTable, hasHeader: boolean): ReadTable => {
  if (table.hasHeader === hasHeader) return table;
  if (!hasHeader)
    return {
      ...table,
      hasHeader,
      header: [],
      headerNumber: 0,
      rows: [table.header, ...table.rows],
      numbers: [table.headerNumber, ...table.numbers],
    };
  const [header = [], ...rows] = table.rows;
  const [headerNumber = 0, ...numbers] = table.numbers;
  return { ...table, hasHeader, header, headerNumber, rows, numbers };
};

export interface FoundRows {
  rows: string[][];
  numbers: number[];
  count: number;
  columnCount: number;
}

export const tableOf = (
  { rows, numbers, count, columnCount }: FoundRows,
  wanted: boolean | undefined,
  { maxRows }: Required<ImportLimits>,
  extra: Partial<ReadTable>,
): ReadTable => {
  const hasHeader = wanted ?? (rows[0] !== undefined && !looksLikeData(rows[0]));
  const dataCount = count - (hasHeader && count > 0 ? 1 : 0);
  if (dataCount > maxRows)
    throw new ImportReadError({ code: "rows", limit: maxRows, found: dataCount });
  const plain: ReadTable = {
    header: [],
    headerNumber: 0,
    rows,
    numbers,
    columnCount,
    hasHeader: false,
    isHeaderGuess: wanted === undefined,
    ...extra,
  };
  return withHeader(plain, hasHeader);
};

export const isBlank = (cells: readonly string[]) => cells.every((cell) => cell.trim() === "");

export const givenTable = (
  { header, rows }: Pick<ReadTable, "header" | "rows">,
  { maxRows, maxColumns, maxCellLength }: Required<ImportLimits>,
): ReadTable => {
  const kept: (readonly string[])[] = [];
  const numbers: number[] = [];
  let columnCount = header.length;
  for (const [index, cells] of [header, ...rows].entries()) {
    const row = index + 1;
    const long = cells.find(({ length }) => length > maxCellLength);
    if (long !== undefined)
      throw new ImportReadError({ code: "cell", limit: maxCellLength, found: long.length, row });
    const width = cells.findLastIndex((cell) => cell !== "") + 1;
    if (width > maxColumns)
      throw new ImportReadError({ code: "columns", limit: maxColumns, found: width, row });
    if (index === 0 || isBlank(cells)) continue;
    kept.push(cells);
    numbers.push(row);
    columnCount = Math.max(columnCount, width);
  }
  checkRowCount({ rows: kept }, maxRows);
  return {
    header,
    headerNumber: 1,
    rows: kept,
    numbers,
    columnCount,
    hasHeader: true,
    isHeaderGuess: false,
  };
};

const code = (character: string) => character.charCodeAt(0);

const quote = code('"');
const lineFeed = code("\n");
const carriageReturn = code("\r");
const space = code(" ");

type Place = "start" | "plain" | "quoted" | "closing" | "closed";

export const createRowReader = (
  separator: string,
  { maxRows, maxColumns, maxCellLength }: Required<ImportLimits>,
) => {
  const between = code(separator);
  const rows: string[][] = [];
  const numbers: number[] = [];
  let count = 0;
  let columnCount = 0;
  let record = 1;
  let row: string[] = [];
  let columns = 0;
  let lastFilled = 0;
  let cell = "";
  let size = 0;
  let place: Place = "start";
  let afterReturn = false;

  const take = (text: string, start: number, end: number) => {
    if (end === start) return;
    size += end - start;
    if (size <= maxCellLength) cell += text.slice(start, end);
  };

  const endCell = () => {
    if (size > maxCellLength)
      throw new ImportReadError({ code: "cell", limit: maxCellLength, found: size, row: record });
    columns += 1;
    if (cell !== "") {
      lastFilled = columns;
      if (columns <= maxColumns) {
        while (row.length < columns - 1) row.push("");
        row.push(cell);
      }
    }
    cell = "";
    size = 0;
    place = "start";
  };

  const endRow = () => {
    endCell();
    if (lastFilled > maxColumns)
      throw new ImportReadError({
        code: "columns",
        limit: maxColumns,
        found: lastFilled,
        row: record,
      });
    if (!isBlank(row)) {
      count += 1;
      if (count === 1) while (row.length < Math.min(columns, maxColumns)) row.push("");
      if (count <= maxRows + 1) {
        rows.push(row);
        numbers.push(record);
        columnCount = Math.max(columnCount, lastFilled);
      }
    }
    row = [];
    columns = 0;
    lastFilled = 0;
    record += 1;
  };

  const push = (text: string) => {
    const { length } = text;
    let at = 0;
    while (at < length) {
      const next = text.charCodeAt(at);
      if (afterReturn) {
        afterReturn = false;
        if (next === lineFeed) {
          at += 1;
          continue;
        }
      }
      if (place === "quoted") {
        const end = text.indexOf('"', at);
        take(text, at, end === -1 ? length : end);
        if (end === -1) return;
        place = "closing";
        at = end + 1;
        continue;
      }
      if (place === "closing" && next === quote) {
        take(text, at, at + 1);
        place = "quoted";
        at += 1;
        continue;
      }
      if (place === "start" && next === quote) {
        place = "quoted";
        at += 1;
        continue;
      }
      if (next === between) {
        endCell();
        at += 1;
        continue;
      }
      if (next === lineFeed || next === carriageReturn) {
        endRow();
        afterReturn = next === carriageReturn;
        at += 1;
        continue;
      }
      if (place === "closing" || place === "closed") {
        if (next !== space) throw new ImportReadError({ code: "brokenQuote", row: record });
        place = "closed";
        at += 1;
        continue;
      }
      let end = at + 1;
      for (; end < length; end += 1) {
        const one = text.charCodeAt(end);
        if (one === between || one === lineFeed || one === carriageReturn) break;
      }
      take(text, at, end);
      place = "plain";
      at = end;
    }
  };

  return {
    push,
    end: () => {
      if (place === "quoted") throw new ImportReadError({ code: "openQuote", row: record });
      if (columns > 0 || place !== "start") endRow();
      return { rows, numbers, count, columnCount };
    },
  };
};

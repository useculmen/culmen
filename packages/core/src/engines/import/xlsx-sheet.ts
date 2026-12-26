import { readStoredText, XmlError } from "../zip/xml.ts";
import type { Pace } from "./pace.ts";
import { ImportReadError, isBlank, type CellNotes, type ImportLimits } from "./table.ts";
import { roundedProblem, type CellProblem } from "./texts.ts";
import { readIsoDate, readNumber, readSerial, withZeros, type ShownAs } from "./xlsx-values.ts";
import { attributesOf, type XmlHandler } from "./xml-scan.ts";

export interface SheetContext {
  shared: readonly (string | number)[];
  shown: readonly ShownAs[];
  is1904: boolean;
  isUncalculated: boolean;
  limits: Required<ImportLimits>;
}

const lastRow = 1_048_576;
const lastColumn = 16_384;
const mostProblems = 1_000_000;

const problems = {
  error: { message: "dataImport.problem.error" },
  formula: { message: "dataImport.problem.formula" },
  rounded: { message: roundedProblem },
  noDate: { message: "dataImport.problem.noDate" },
} as const satisfies Record<string, CellProblem>;

export const mostRaw = ({ maxCellLength }: Required<ImportLimits>): number => maxCellLength * 8;

const wholeNumber = (text: string | undefined, most: number) => {
  if (!text) throw new XmlError();
  let found = 0;
  for (let at = 0; at < text.length; at += 1) {
    const digit = text.charCodeAt(at) - 48;
    if (digit < 0 || digit > 9) throw new XmlError();
    found = found * 10 + digit;
  }
  if (found > most) throw new XmlError();
  return found;
};

const answers = new Map([
  ["1", "TRUE"],
  ["true", "TRUE"],
  ["0", "FALSE"],
  ["false", "FALSE"],
]);

export const isTrue = (text: string | undefined): boolean => text === "1" || text === "true";

const place = (reference: string) => {
  let at = 0;
  let column = 0;
  for (; at < reference.length; at += 1) {
    const letter = reference.charCodeAt(at) - 64;
    if (letter < 1 || letter > 26) break;
    column = column * 26 + letter;
  }
  const row = wholeNumber(reference.slice(at), lastRow);
  if (column < 1 || column > lastColumn || row < 1) throw new XmlError();
  return { row, column: column - 1 };
};

const createNotes = () => {
  const numbers = new Map<number, Uint8Array>();
  const found = new Map<number, CellProblem>();
  const notes: CellNotes = {
    isNumber: (row, column) => ((numbers.get(column)?.[row >> 3] ?? 0) & (1 << (row & 7))) !== 0,
    problemAt: (row, column) => found.get(row * lastColumn + column),
  };
  return {
    notes,
    addProblem: (row: number, column: number, problem: CellProblem) => {
      if (found.size === mostProblems)
        throw new ImportReadError({ code: "problems", limit: mostProblems });
      found.set(row * lastColumn + column, problem);
    },
    addNumber: (row: number, column: number) => {
      const known = numbers.get(column) ?? new Uint8Array(1024);
      const at = row >> 3;
      let marks = known;
      if (at >= known.length) {
        marks = new Uint8Array(Math.max(at + 1, known.length * 2));
        marks.set(known);
      }
      marks[at]! |= 1 << (row & 7);
      numbers.set(column, marks);
    },
    clear: (row: number, column: number) => {
      found.delete(row * lastColumn + column);
      const marks = numbers.get(column);
      if (marks && row >> 3 < marks.length) marks[row >> 3]! &= ~(1 << (row & 7));
    },
  };
};

const indexFrom = (within: readonly number[], number: number) => {
  let low = 0;
  let high = within.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (within[middle]! < number) low = middle + 1;
    else high = middle;
  }
  return low;
};

export const createSheetReader = ({
  shared,
  shown,
  is1904,
  isUncalculated,
  limits,
}: SheetContext) => {
  const { maxRows, maxColumns, maxCellLength } = limits;
  const rows: string[][] = [];
  const numbers: number[] = [];
  const surplus: number[][] = [];
  const surplusNumbers: number[] = [];
  const { notes, addProblem, addNumber, clear } = createNotes();
  const hiddenColumns: (readonly [from: number, to: number])[] = [];
  const filled = new Uint8Array(lastColumn);
  const merges: string[] = [];
  let count = 0;
  let columnCount = 0;
  const hiddenRows = new Set<number>();
  let row = 0;
  let isHidden = false;
  let isPlaced = false;
  let cells: string[] = [];
  let surplusColumns: number[] = [];
  let hasProblem = false;
  let last = 0;
  let column = -1;
  let type = "n";
  let style = 0;
  let hasFormula = false;
  let hasValue = false;
  let isText = false;
  let raw = "";
  let rawSize = 0;

  const isKept = () => count <= maxRows;

  const refuseLong = (found: number): never => {
    throw new ImportReadError({ code: "cell", limit: maxCellLength, found, row });
  };

  const store = (text: string, problem?: CellProblem) => {
    if (text.length > maxCellLength) refuseLong(text.length);
    if (text === "" && !problem) return;
    last = column + 1;
    filled[column] = 1;
    if (last > maxColumns) return;
    if (!isKept()) {
      if (problem || text.trim() !== "") surplusColumns.push(column);
      return;
    }
    while (cells.length < column) cells.push("");
    cells.push(text);
    if (!problem) return;
    hasProblem = true;
    addProblem(row, column, problem);
  };

  const storeNumber = (text: string) => {
    const format = shown[style];
    if (!format) throw new XmlError();
    const number = readNumber(text, format.kind === "number" ? format.percents : 0);
    if (!number) return store(text, problems.error);
    if (isUncalculated && hasFormula && Number(text) === 0)
      return store(number.text, problems.formula);
    if (format.kind !== "number") {
      const date = readSerial(Number(text), format.kind, is1904);
      return date === undefined ? store(number.text, problems.noDate) : store(date);
    }
    store(withZeros(number.text, format.width), number.isRounded ? problems.rounded : undefined);
    if (number.text.includes(".") && last <= maxColumns && isKept()) addNumber(row, column);
  };

  const endCell = () => {
    if (rawSize > raw.length) refuseLong(rawSize);
    if (type === "inlineStr") return store(readStoredText(raw));
    if (type === "str") return store(readStoredText(raw), missing());
    const text = raw.trim();
    if (text === "") return store("", missing());
    switch (type) {
      case "s": {
        const found = shared[wholeNumber(text, shared.length - 1)]!;
        return typeof found === "number" ? refuseLong(found) : store(found);
      }
      case "b": {
        const answer = answers.get(text.toLowerCase());
        return answer === undefined ? store(text, problems.error) : store(answer);
      }
      case "e":
        return store(readStoredText(text), problems.error);
      case "d": {
        const date = readIsoDate(text, shown[style]?.kind ?? "number");
        return store(
          date ?? readStoredText(text),
          date === undefined ? problems.noDate : undefined,
        );
      }
      case "n":
        return storeNumber(text);
      default:
        throw new XmlError();
    }
  };

  const missing = () =>
    hasFormula && raw === "" && !(type === "str" && hasValue) ? problems.formula : undefined;

  const endRow = () => {
    if (last > maxColumns)
      throw new ImportReadError({ code: "columns", limit: maxColumns, found: last, row });
    if (isKept()) {
      if (!hasProblem && isBlank(cells)) return;
      rows.push(cells);
      numbers.push(row);
    } else {
      if (surplusColumns.length === 0) return;
      surplus.push(surplusColumns);
      surplusNumbers.push(row);
    }
    columnCount = Math.max(columnCount, last);
    count += 1;
    if (isHidden) hiddenRows.add(row);
  };

  const openRow = ({ r, hidden }: Readonly<Record<string, string>>) => {
    const next = r === undefined ? row + 1 : wholeNumber(r, lastRow);
    if (next <= row || next > lastRow) throw new XmlError();
    row = next;
    isHidden = isTrue(hidden);
    isPlaced = r !== undefined;
    cells = [];
    surplusColumns = [];
    hasProblem = false;
    last = 0;
    column = -1;
  };

  const openCell = ({ r, t = "n", s = "0" }: Readonly<Record<string, string>>) => {
    let next = column + 1;
    if (r !== undefined) {
      const found = place(r);
      if (!isPlaced && found.row > row) row = found.row;
      if (found.row !== row) throw new XmlError();
      next = found.column;
    }
    isPlaced = true;
    if (next <= column || next >= lastColumn) throw new XmlError();
    column = next;
    type = t;
    style = wholeNumber(s, lastColumn * 4);
    hasFormula = false;
    hasValue = false;
    raw = "";
    rawSize = 0;
  };

  const openInCell = (name: string, path: readonly string[]) => {
    const depth = path.length;
    if (depth === 4 && name === "f") hasFormula = true;
    else if (depth === 4 && (name === "v" || name === "is")) {
      if (hasValue || (name === "is" && type !== "inlineStr")) throw new XmlError();
      hasValue = true;
      isText = name === "v";
    } else if (name === "t" && path[4] === "is")
      isText = depth === 5 || (depth === 6 && path[5] === "r");
  };

  const handler: XmlHandler = {
    open: (name, attributes, path) => {
      const depth = path.length;
      if (depth === 0) {
        if (name !== "worksheet") throw new XmlError();
        return;
      }
      if (path[1] === "sheetData") {
        if (depth === 2) {
          if (name === "row") openRow(attributesOf(attributes));
        } else if (path[2] === "row") {
          if (depth === 3) {
            if (name === "c") openCell(attributesOf(attributes));
          } else if (path[3] === "c") openInCell(name, path);
        }
        return;
      }
      if (depth !== 2) return;
      if (name === "col" && path[1] === "cols") {
        const { min, max, hidden } = attributesOf(attributes);
        if (hiddenColumns.length > lastColumn) throw new XmlError();
        if (isTrue(hidden))
          hiddenColumns.push([
            wholeNumber(min, lastColumn) - 1,
            Math.min(wholeNumber(max, 999_999_999), lastColumn),
          ]);
      } else if (name === "mergeCell" && path[1] === "mergeCells")
        merges.push(attributesOf(attributes)["ref"] ?? "");
    },
    text: (part) => {
      if (!isText) return;
      rawSize += part.length;
      if (rawSize <= mostRaw(limits)) raw += part;
    },
    close: (name, path) => {
      if (path[1] !== "sheetData") return;
      isText = false;
      if (path.length === 3 && name === "c" && path[2] === "row") endCell();
      else if (path.length === 2 && name === "row") endRow();
    },
  };

  const clearMerged = async (pace: Pace) => {
    let left = (rows.length + surplus.length) * maxColumns + merges.length;
    for (const reference of merges) {
      const [from = "", to = from, ...more] = reference.split(":");
      if (more.length > 0) throw new XmlError();
      const first = place(from);
      const end = place(to);
      if (first.column >= columnCount) continue;
      for (
        let index = indexFrom(numbers, first.row);
        (numbers[index] ?? Infinity) <= end.row;
        index += 1
      ) {
        const line = rows[index]!;
        const number = numbers[index]!;
        const width = Math.min(end.column + 1, line.length);
        left -= Math.max(width - first.column, 1);
        if (left < 0) throw new XmlError();
        for (let at = first.column; at < width; at += 1) {
          if (number === first.row && at === first.column) continue;
          line[at] = "";
          clear(number, at);
        }
        if (pace.isDue()) await pace.rest();
      }
      const start = indexFrom(surplusNumbers, first.row);
      for (let index = start; (surplusNumbers[index] ?? Infinity) <= end.row; index += 1) {
        const columns = surplus[index]!;
        left -= Math.max(columns.length, 1);
        if (left < 0) throw new XmlError();
        const isFirst = surplusNumbers[index] === first.row;
        surplus[index] = columns.filter(
          (at) => at < first.column || at > end.column || (isFirst && at === first.column),
        );
        if (pace.isDue()) await pace.rest();
      }
      if (pace.isDue()) await pace.rest();
    }
    columnCount = 0;
    let kept = 0;
    for (const [index, line] of rows.entries()) {
      const number = numbers[index]!;
      if (pace.isDue()) await pace.rest();
      const width =
        line.findLastIndex((cell, at) => cell !== "" || notes.problemAt(number, at) !== undefined) +
        1;
      line.length = width;
      if (isBlank(line) && !line.some((_, at) => notes.problemAt(number, at))) {
        hiddenRows.delete(number);
        continue;
      }
      columnCount = Math.max(columnCount, width);
      rows[kept] = line;
      numbers[kept] = number;
      kept += 1;
    }
    const surplusCount = surplus.filter((columns) => columns.length > 0).length;
    count = kept + surplusCount;
    if (surplusCount > 0 && count <= maxRows + 1) throw new XmlError(true);
    rows.length = kept;
    numbers.length = kept;
  };

  return {
    handler,
    end: async (pace: Pace) => {
      if (merges.length > 0) await clearMerged(pace);
      const [first] = rows;
      if (first) rows[0] = Array.from({ length: columnCount }, (_, at) => first[at] ?? "");
      let hiddenCount = 0;
      for (let at = 0; at < columnCount; at += 1)
        if (filled[at] === 1 && hiddenColumns.some(([from, to]) => at >= from && at < to))
          hiddenCount += 1;
      return {
        rows,
        numbers,
        count,
        columnCount,
        notes,
        hiddenRows: hiddenRows.size,
        hiddenColumns: hiddenCount,
      };
    },
  };
};

import { cellsToText, textToCells } from "@ui-sdk/core";
import { indexOfRow, rowAt, type GridBlocks, type GridOrder } from "./blocks.ts";
import {
  columnOptions,
  columnType,
  createCellText,
  editText,
  readCell,
  type CellReading,
  type GridTranslate,
} from "./columns.ts";
import type { GridPosition } from "./move.ts";
import type { GridRow, RowSource } from "./source.ts";
import type { GridColumn } from "./view.ts";

export { cellsToText, textToCells };

export const mostCopied = 500_000;

export const mostChanged = 50_000;

export interface GridRange {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export const rangeBetween = (a: GridPosition, b: GridPosition): GridRange => ({
  top: Math.min(a.row, b.row),
  bottom: Math.max(a.row, b.row),
  left: Math.min(a.column, b.column),
  right: Math.max(a.column, b.column),
});

export const cellsIn = ({ top, bottom, left, right }: GridRange) =>
  (bottom - top + 1) * (right - left + 1);

export const widthOf = (cells: readonly (readonly string[])[]) =>
  cells.reduce((width, line) => Math.max(width, line.length), 0);

export const pasteRange = (
  { top, bottom, left, right }: GridRange,
  cells: readonly (readonly string[])[],
): GridRange => {
  const rows = cells.length;
  const columns = widthOf(cells);
  const fits = (bottom - top + 1) % rows === 0 && (right - left + 1) % columns === 0;
  return fits
    ? { top, bottom, left, right }
    : { top, bottom: top + rows - 1, left, right: left + columns - 1 };
};

export const loadedRows = <T>(
  blocks: GridBlocks<T>,
  { top, bottom }: GridRange,
): GridRow<T>[] | undefined => {
  const rows: GridRow<T>[] = [];
  for (let index = top; index <= bottom; index += 1) {
    const row = rowAt(blocks, index);
    if (!row) return undefined;
    rows.push(row);
  }
  return rows;
};

export const readRows = async <T>(
  source: RowSource<T>,
  order: GridOrder,
  { top, bottom }: GridRange,
): Promise<GridRow<T>[] | undefined> => {
  const count = bottom - top + 1;
  const rows: GridRow<T>[] = [];
  const { signal } = new AbortController();
  while (rows.length < count) {
    const page = await source.query(
      { ...order, offset: top + rows.length, limit: count - rows.length },
      signal,
    );
    if (page.rows.length === 0) return undefined;
    for (const row of page.rows) rows.push(row);
  }
  return new Set(rows.map(({ id }) => id)).size === rows.length ? rows.slice(0, count) : undefined;
};

export const loadedRow = <T>(blocks: GridBlocks<T>, id: string): GridRow<T> | undefined => {
  const index = indexOfRow(blocks, id);
  return index === undefined ? undefined : rowAt(blocks, index);
};

const directionMarks = /[\u200e\u200f\u061c]/g;

export const createCopyText = (locale?: string) => {
  const numbers = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 20,
    numberingSystem: "latn",
    useGrouping: false,
  });
  const shown = createCellText(locale);
  return <T extends object>(column: GridColumn<T>, value: unknown, row: T): string => {
    if (typeof value === "number" && Number.isFinite(value) && !column.parse)
      return numbers.format(value).replace(directionMarks, "");
    const isObject = typeof value === "object" && value !== null && !(value instanceof Date);
    return isObject || columnType(column) === "choice"
      ? shown(column, value, row)
      : editText(column, value);
  };
};

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createNumberReader = (locale?: string) => {
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn" }).formatToParts(1234567.5);
  const find = (type: string, otherwise: string) =>
    escaped(parts.find((part) => part.type === type)?.value.replace(/\s/g, " ") ?? otherwise);
  const group = find("group", ",");
  const decimal = find("decimal", ".");
  const grouped = new RegExp(`^[+-]?\\d{1,3}(${group}\\d{2,3})*${group}\\d{3}(${decimal}\\d+)?$`);
  const plain = new RegExp(`^[+-]?\\d*(${decimal}\\d+)?$`);
  return (given: string) => {
    const text = given
      .replace(directionMarks, "")
      .trim()
      .replace(/\s/g, " ")
      .replace("\u2212", "-");
    return grouped.test(text) || plain.test(text)
      ? text.replaceAll(new RegExp(group, "g"), "").replace(new RegExp(decimal), ".")
      : text;
  };
};

export const createPasteReader = (t: GridTranslate, locale?: string) => {
  const numberText = createNumberReader(locale);
  return <T extends object>(column: GridColumn<T>, text: string, row: T): CellReading => {
    if (column.parse) return readCell(column, text, row, t);
    const type = columnType(column);
    if (type === "number") return readCell(column, numberText(text), row, t);
    if (type === "date") return readCell(column, text.trim(), row, t);
    if (type !== "choice") return readCell(column, text, row, t);
    const wanted = text.trim().toLocaleLowerCase(locale);
    const option =
      columnOptions(column).find(({ value }) => value === text) ??
      columnOptions(column).find(({ label }) => label.toLocaleLowerCase(locale) === wanted);
    return readCell(column, option?.value ?? text.trim(), row, t);
  };
};

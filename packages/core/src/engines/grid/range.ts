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

export const pasteRange = (
  { top, bottom, left, right }: GridRange,
  cells: readonly (readonly string[])[],
): GridRange => {
  const rows = cells.length;
  const columns = Math.max(...cells.map((line) => line.length));
  const fits = (bottom - top + 1) % rows === 0 && (right - left + 1) % columns === 0;
  return fits
    ? { top, bottom, left, right }
    : { top, bottom: top + rows - 1, left, right: left + columns - 1 };
};

export const loadRows = <T>(
  source: RowSource<T>,
  order: GridOrder,
  blocks: GridBlocks<T>,
  { top, bottom }: GridRange,
): GridRow<T>[] | Promise<GridRow<T>[]> => {
  const known = Array.from({ length: bottom - top + 1 }, (_, at) => rowAt(blocks, top + at));
  const isMissing = (row: GridRow<T> | undefined) => row === undefined;
  if (!known.some(isMissing)) return known as GridRow<T>[];
  const { signal } = new AbortController();
  const fill = async () => {
    let at = known.findIndex(isMissing);
    while (at !== -1) {
      const next = known.findIndex((row, index) => index > at && row !== undefined);
      const page = await source.query(
        { ...order, offset: top + at, limit: (next === -1 ? known.length : next) - at },
        signal,
      );
      if (page.rows.length === 0) throw new RangeError("The source has fewer rows than it said.");
      for (const row of page.rows) if (at < known.length) known[at++] ??= row;
      at = known.findIndex(isMissing);
    }
    return known as GridRow<T>[];
  };
  return fill();
};

export const loadedRow = <T>(blocks: GridBlocks<T>, id: string): GridRow<T> | undefined => {
  const index = indexOfRow(blocks, id);
  return index === undefined ? undefined : rowAt(blocks, index);
};

export const createCopyText = (locale?: string) => {
  const numbers = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 20,
    numberingSystem: "latn",
    useGrouping: false,
  });
  const shown = createCellText(locale);
  return <T extends object>(column: GridColumn<T>, value: unknown, row: T): string => {
    if (typeof value === "number" && Number.isFinite(value) && !column.parse)
      return numbers.format(value);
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
    const text = given.trim().replace(/\s/g, " ").replace("\u2212", "-");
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

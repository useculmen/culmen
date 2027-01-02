import { pickedDateFormat } from "../../date-format.ts";
import type { SortDirection } from "../../data-table.ts";
import { filterFieldOptions, type FilterFieldType, type FilterOption } from "../../filter.ts";
import type { dataGridMessages } from "../../messages/data-grid.ts";
import type { TranslateGroup } from "../../translate.ts";
import { orderColumns, shownWidth, type ColumnWidths } from "../columns/arrange.ts";
import type { GridColumn } from "./view.ts";

const defaultWidth = 10;

export const columnType = <T extends object>({ type, options }: GridColumn<T>): FilterFieldType =>
  type ?? (options ? "choice" : "text");

export const columnOptions = <T extends object>(column: GridColumn<T>): FilterOption[] =>
  filterFieldOptions({ ...column, label: column.header });

export const columnAlign = <T extends object>(column: GridColumn<T>) =>
  column.align ?? (columnType(column) === "number" ? "end" : "start");

export const cellValue = <T extends object>(column: GridColumn<T>, row: T): unknown =>
  column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];

export const arrangeColumns = <C extends { key: string; pin?: "start" | "end" }>(
  columns: readonly C[],
  order?: readonly string[],
): C[] => {
  const ordered = orderColumns(columns, order);
  return [
    ...ordered.filter(({ pin }) => pin === "start"),
    ...ordered.filter(({ pin }) => pin === undefined),
    ...ordered.filter(({ pin }) => pin === "end"),
  ];
};

export const widthOfColumn = <T extends object>(
  column: GridColumn<T>,
  widths: ColumnWidths = {},
): number => shownWidth(column, widths) ?? column.minWidth ?? defaultWidth;

export const columnTitle = <T extends object>({ bands = [], header }: GridColumn<T>): string =>
  [...bands, header].join(", ");

export const headerRows = <T extends object>(columns: readonly GridColumn<T>[]): number =>
  1 + Math.max(0, ...columns.map(({ bands = [] }) => bands.length));

export interface HeaderBand {
  label: string;
  start: number;
  count: number;
  pin?: "start" | "end";
}

export const headerBands = <T extends object>(
  columns: readonly GridColumn<T>[],
): readonly (readonly HeaderBand[])[] =>
  Array.from({ length: headerRows(columns) - 1 }, (_, level) => {
    const line: HeaderBand[] = [];
    let last: GridColumn<T> | undefined;
    for (const [at, column] of columns.entries()) {
      const { bands = [], pin } = column;
      const continues =
        last !== undefined &&
        last.pin === pin &&
        ((last.bands ?? [])[level] !== undefined) === (bands[level] !== undefined) &&
        bands.slice(0, level + 1).every((label, depth) => label === last!.bands?.[depth]);
      if (continues) line.at(-1)!.count += 1;
      else line.push({ label: bands[level] ?? "", start: at + 1, count: 1, ...(pin && { pin }) });
      last = column;
    }
    return line;
  });

export interface ColumnLayout {
  template: string;
  width: string;
  pinned: string;
  insets: ReadonlyMap<string, string>;
}

export const columnLayout = <T extends object>(
  columns: readonly GridColumn<T>[],
  widths: ColumnWidths = {},
): ColumnLayout => {
  const sizes = columns.map((column) => widthOfColumn(column, widths));
  const insets = new Map<string, string>();
  const pinTo = (side: "start" | "end", places: Iterable<number>) => {
    let inset = 0;
    for (const at of places) {
      const { key, pin } = columns[at]!;
      if (pin !== side) continue;
      insets.set(key, `${inset}rem`);
      inset += sizes[at]!;
    }
    return inset;
  };
  const pinned = pinTo("start", columns.keys());
  pinTo("end", [...columns.keys()].toReversed());
  return {
    template: columns
      .map(({ key, width, pin }, at) =>
        width === undefined && !pin && widths[key] === undefined
          ? `minmax(${sizes[at]}rem, 1fr)`
          : `${sizes[at]}rem`,
      )
      .join(" "),
    pinned: `${pinned}rem`,
    width: `${sizes.reduce((sum, size) => sum + size, 0)}rem`,
    insets,
  };
};

const insetProperty = (at: number) => `--culmen-data-grid-inset-${at + 1}`;

export const insetValues = (
  columns: readonly { key: string; pin?: "start" | "end" }[],
): ReadonlyMap<string, string> =>
  new Map(columns.flatMap(({ key, pin }, at) => (pin ? [[key, `var(${insetProperty(at)})`]] : [])));

export const insetProperties = (
  columns: readonly { key: string; pin?: "start" | "end" }[],
  { insets }: ColumnLayout,
): Record<string, string> =>
  Object.fromEntries(
    columns.flatMap(({ key }, at) => {
      const inset = insets.get(key);
      return inset === undefined ? [] : [[insetProperty(at), inset]];
    }),
  );

export interface ColumnControls {
  move: boolean;
  resize: boolean;
}

export const hasColumnMenu = (
  { movable = true, resizable = true }: { movable?: boolean; resizable?: boolean },
  can: ColumnControls,
): boolean => (can.move && movable) || (can.resize && resizable);

const isBlank = (value: unknown) =>
  value === undefined || value === null || value === "" || Number.isNaN(value);

const isoDay = /^\d{4}-\d{2}-\d{2}/;

const dayOf = (value: unknown): string | undefined =>
  value instanceof Date
    ? Number.isNaN(value.getTime())
      ? undefined
      : value.toISOString().slice(0, 10)
    : isoDay.exec(String(value))?.[0];

const isUnreadable = (value: unknown) =>
  value === undefined ||
  Number.isNaN(value) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

export const createCellText = (locale?: string) => {
  const numbers = new Intl.NumberFormat(locale);
  const days = pickedDateFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const knownDays = new Map<string, string>();
  const dayText = (day: string) => {
    const known = knownDays.get(day);
    if (known !== undefined) return known;
    const date = new Date(day);
    const said = isUnreadable(date) ? day : days.format(date);
    knownDays.set(day, said);
    return said;
  };
  const labels = new WeakMap<object, ReadonlyMap<string, string>>();
  const labelsOf = <T extends object>(column: GridColumn<T>) => {
    const options = column.options ?? [];
    const known =
      labels.get(options) ??
      new Map(columnOptions(column).map(({ value, label }) => [value, label]));
    labels.set(options, known);
    return known;
  };
  return <T extends object>(column: GridColumn<T>, value: unknown, row: T): string => {
    if (column.format) return column.format(value, row);
    if (isBlank(value)) return "";
    const type = columnType(column);
    if (type === "number" && typeof value === "number") return numbers.format(value);
    if (type === "date") {
      const day = dayOf(value);
      return day === undefined ? String(value) : dayText(day);
    }
    if (type === "choice") return labelsOf(column).get(String(value)) ?? String(value);
    return String(value);
  };
};

export const editText = <T extends object>(column: GridColumn<T>, value: unknown): string =>
  isBlank(value) ? "" : columnType(column) === "date" ? (dayOf(value) ?? "") : String(value);

export type GridTranslate = TranslateGroup<typeof dataGridMessages>;

export type CellReading = { value: unknown } | { problem: string };

export const readCell = <T extends object>(
  column: GridColumn<T>,
  text: string,
  row: T,
  t: GridTranslate,
): CellReading => {
  if (column.parse) {
    try {
      const value = column.parse(text, row);
      return isUnreadable(value) ? { problem: t("dataGrid.invalid") } : { value };
    } catch (cause) {
      const said = cause instanceof Error ? cause.message : "";
      return { problem: said || t("dataGrid.invalid") };
    }
  }
  const type = columnType(column);
  if (type === "text") return { value: text };
  if (text.trim() === "") return { value: null };
  if (type === "number") {
    const value = Number(text);
    return Number.isFinite(value) ? { value } : { problem: t("dataGrid.invalidNumber") };
  }
  if (type === "date") {
    const value = new Date(text);
    if (!isoDay.test(text) || isUnreadable(value)) return { problem: t("dataGrid.invalidDate") };
    return { value: cellValue(column, row) instanceof Date ? value : text };
  }
  return columnOptions(column).some((option) => option.value === text)
    ? { value: text }
    : { problem: t("dataGrid.invalid") };
};

export const sortText = (
  column: string,
  direction: SortDirection | undefined,
  t: GridTranslate,
): string =>
  direction === "ascending"
    ? t("dataGrid.sortedAscending", { column })
    : direction === "descending"
      ? t("dataGrid.sortedDescending", { column })
      : t("dataGrid.sortRemoved");

import type { DataTableColumn, DataTableExportSource, DataTableRow } from "../../data-table.ts";
import type { ExportColumn, ExportRequest, ExportRow, ExportTable } from "./index.ts";
import { dayText, exportValueOf } from "./values.ts";

export type ExportRowsOf<T extends object> = (
  request: ExportRequest,
  signal: AbortSignal,
) => Promise<readonly T[]> | AsyncIterable<readonly T[]>;

export interface DataTableExportOptions<T extends object> {
  request: ExportRequest;
  columns: readonly DataTableColumn<T>[];
  noGroup: string;
  widths?: Readonly<Record<string, number>> | undefined;
  exportRows?: ExportRowsOf<T> | undefined;
}

const pageSize = 1000;

function* pagesOf(rows: Iterable<ExportRow>) {
  let page: ExportRow[] = [];
  for (const row of rows) {
    page.push(row);
    if (page.length < pageSize) continue;
    yield page;
    page = [];
  }
  yield page;
}

const dataPages = async function* <T>(given: Promise<readonly T[]> | AsyncIterable<readonly T[]>) {
  if (Symbol.asyncIterator in given) yield* given;
  else yield await given;
};

export const dataTableExport = <T extends object>(
  { rows: held, groupOf, source, valueOf }: DataTableExportSource<T>,
  { request, columns, noGroup, widths, exportRows }: DataTableExportOptions<T>,
): ExportTable => {
  const shown = request.columns.flatMap(
    (key) => columns.find((column) => column.key === key) ?? [],
  );
  const grouping = columns.find(({ key }) => key === request.groupBy);
  const { getSubRows, getRowId, hasRowIds, rowCount } = source;
  const isNested = getSubRows !== undefined;

  const exportedRow = (row: T, level: number): ExportRow => ({
    cells: shown.map((column) => exportValueOf(column, valueOf(row, column.key, column), row)),
    ...(isNested && { level }),
  });

  const groupRow = (row: T): ExportRow => {
    const { exportValue, ...column } = grouping ?? {};
    const value = exportValueOf(
      exportValue ? { ...column, exportValue } : column,
      valueOf(row, request.groupBy!, grouping),
      row,
    );
    const label = value instanceof Date && grouping?.type === "date" ? dayText(value) : value;
    return { kind: "group", cells: [label === null || label === "" ? noGroup : String(label)] };
  };

  const withGroups = () => {
    let last: string | undefined;
    return function* (top: T, rows: Iterable<ExportRow>): Generator<ExportRow> {
      const group = groupOf?.(top);
      if (group !== undefined && group !== last) yield groupRow(top);
      last = group;
      yield* rows;
    };
  };

  const heldRows = () => {
    const chosen = request.rows === "selected" ? new Set(request.selection) : null;
    const entriesOf = function* (
      { id, original, subRows }: DataTableRow<T>,
      level: number,
    ): Generator<{ row: T; level: number }> {
      const isChosen = !chosen || chosen.has(id);
      if (isChosen) yield { row: original, level };
      for (const child of subRows) yield* entriesOf(child, isChosen ? level + 1 : level);
    };
    const tops = held
      .map((row) => ({ top: row.original, entries: [...entriesOf(row, 1)] }))
      .filter(({ entries }) => entries.length > 0);
    const addGroup = withGroups();
    const rows = function* () {
      for (const { top, entries } of tops)
        yield* addGroup(
          top,
          entries.map(({ row, level }) => exportedRow(row, level)),
        );
    };
    return {
      total: tops.reduce((sum, { entries }) => sum + entries.length, 0),
      pages: async function* () {
        yield* pagesOf(rows());
      },
    };
  };

  const askedRows = (ask: ExportRowsOf<T>) => {
    const written = new Set<string>();
    const chosen = request.rows === "selected" ? new Set(request.selection) : null;
    const addGroup = withGroups();
    const branch = function* (
      row: T,
      index: number,
      level: number,
      isNestedRow: boolean,
    ): Generator<ExportRow> {
      const id = hasRowIds ? getRowId(row, index) : undefined;
      if (id !== undefined && written.has(id)) return;
      const isLeftOut = isNestedRow && id !== undefined && chosen !== null && !chosen.has(id);
      if (!isLeftOut) {
        if (id !== undefined) written.add(id);
        yield exportedRow(row, level);
      }
      for (const [at, child] of (getSubRows?.(row) ?? []).entries())
        yield* branch(child, at, isLeftOut ? level : level + 1, true);
    };
    const rowsOf = function* (page: readonly T[]) {
      for (const [index, row] of page.entries()) {
        const rows = [...branch(row, index, 1, false)];
        if (rows.length > 0) yield* addGroup(row, rows);
      }
    };
    const count = request.rows === "selected" ? request.selection.length : rowCount;
    return {
      total: isNested ? null : (count ?? null),
      pages: async function* (signal: AbortSignal) {
        for await (const page of dataPages(ask(request, signal))) yield* pagesOf(rowsOf(page));
      },
    };
  };

  const exportedColumn = (column: DataTableColumn<T>): ExportColumn => {
    const { key, header, type, align } = column;
    const width = widths && (widths[key] ?? column.width);
    return {
      key,
      header,
      ...(type === "date" && { type }),
      ...(align && { align }),
      ...(width !== undefined && { width }),
    };
  };

  return {
    name: request.name,
    columns: shown.map(exportedColumn),
    ...(source.manual && exportRows ? askedRows(exportRows) : heldRows()),
  };
};

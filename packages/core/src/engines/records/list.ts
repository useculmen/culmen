import { columnValue, type DataTableColumn } from "../../data-table.ts";
import { matchesFilters, type FilterRule } from "../../filter.ts";
import type { LoadStatus } from "../../load-state.ts";
import { orderOf } from "../columns/arrange.ts";
import type { RecordRun } from "./runs.ts";
import type { RecordView } from "./view.ts";

export const countRecords = <T extends object>(
  rows: readonly T[],
  columns: readonly DataTableColumn<T>[],
  filters: readonly FilterRule[],
): number => {
  if (filters.length === 0) return rows.length;
  const known = new Map(columns.map((column) => [column.key, column]));
  return rows.filter((row) =>
    matchesFilters((key) => columnValue(row, key, known.get(key)), filters),
  ).length;
};

export const recordPage = ({ page, pageSize }: RecordView, total: number | null): number =>
  Math.min(page, Math.max(1, Math.ceil((total ?? 0) / pageSize)));

export const movedColumns = (
  columns: readonly { key: string }[],
  order: readonly string[],
  moved: readonly string[],
): string[] => {
  const members = new Set(moved);
  const places = moved[Symbol.iterator]();
  const next = orderOf(columns, order).map((key) =>
    members.has(key) ? places.next().value! : key,
  );
  return next.every((key, at) => key === columns[at]!.key) ? [] : next;
};

export interface RecordLoad {
  hasRows: boolean;
  loading: boolean;
  failed: boolean;
  outdated: boolean;
  empty: "nothing-yet" | "no-match" | null;
}

const shown = (status: LoadStatus, empty = false) => ({ status, empty, isFirst: false });

export const recordLoad = ({
  hasRows,
  loading,
  failed,
  outdated,
  empty,
}: RecordLoad): { status: LoadStatus; empty: boolean; isFirst: boolean } => {
  if (loading && !hasRows && !outdated) return { ...shown("done"), isFirst: true };
  if (failed && !hasRows) return shown("failed", true);
  if (empty) return shown("done", true);
  if (loading) return shown("running");
  return shown(failed || (outdated && hasRows) ? "failed" : "done");
};

export const selectionAfter = (
  { status, done, total, failures }: RecordRun,
  ids: readonly string[],
): readonly string[] => {
  if (status === "running") return ids;
  if (status === "done") return [];
  const failed = [...new Set(failures.map(({ id }) => id))];
  if (status === "failed") return failed.length > 0 ? failed : ids;
  return total === ids.length ? [...failed, ...ids.slice(done)] : ids;
};

export const idsGone = (last: ReadonlySet<string>, now: ReadonlySet<string>): string[] =>
  [...last].filter((id) => !now.has(id));

export const rowNames = <T extends object>(
  rows: readonly T[],
  columns: readonly DataTableColumn<T>[],
  getRowId: (row: T) => string,
  ids: readonly string[],
): [id: string, name: string][] => {
  const [first] = columns;
  if (!first) return [];
  const wanted = new Set(ids);
  return rows.flatMap((row): [string, string][] => {
    const id = getRowId(row);
    return wanted.has(id) ? [[id, String(columnValue(row, first.key, first) ?? id)]] : [];
  });
};

import { referenceVersion, type ReferenceTarget } from "../../reference.ts";
import { cellValue, columnTitle, type GridTranslate } from "./columns.ts";
import type { GridRow } from "./source.ts";
import type { GridColumn } from "./view.ts";

export const mostReferred = 1000;

export interface ReferredCells {
  rows: readonly string[];
  columns: readonly string[] | null;
}

export const referredCells = (target: ReferenceTarget): ReferredCells | undefined => {
  if (target.kind === "cells") return { rows: target.rows, columns: target.columns };
  return target.kind === "items" ? { rows: target.items, columns: null } : undefined;
};

export const targetOf = ({ rows, columns }: ReferredCells): ReferenceTarget =>
  columns ? { kind: "cells", rows, columns } : { kind: "items", items: rows };

export const versionOfCells = <T extends object>(
  cells: ReferredCells,
  columns: readonly GridColumn<T>[],
  rows: readonly GridRow<T>[],
): string | null => {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const found = cells.rows.map((id) => byId.get(id));
  if (!found.every((row) => row !== undefined)) return null;
  if (!cells.columns) return referenceVersion(found.map(({ version }) => version));
  const within = cells.columns.map((key) => columns.find((column) => column.key === key));
  if (!within.every((column) => column !== undefined)) return null;
  return referenceVersion(
    found.flatMap(({ data }) => within.map((column) => cellValue(column, data) ?? null)),
  );
};

export const labelOfCells = <T extends object, C extends GridColumn<T>>(
  cells: ReferredCells,
  row: GridRow<T>,
  columns: readonly C[],
  textOf: (column: C, value: unknown, row: T) => string,
  t: GridTranslate,
): string => {
  const andMore = (first: string, count: number) =>
    count > 0 ? t("dataGrid.andMore", { first, count }) : first;
  const naming = columns[0]!;
  const name = textOf(naming, cellValue(naming, row.data), row.data) || row.id;
  const rowText = andMore(name, cells.rows.length - 1);
  const first = columns.find(({ key }) => cells.columns?.includes(key));
  return cells.columns && first
    ? t("dataGrid.referTo", {
        column: andMore(columnTitle(first), cells.columns.length - 1),
        row: rowText,
      })
    : rowText;
};

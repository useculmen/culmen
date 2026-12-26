"use client";

import {
  importRowColumns,
  onlyProblems,
  watchWide,
  type ImportRow,
  type ImportState,
} from "@culmen/core/engines/import";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DataGrid } from "../data-grid/data-grid.tsx";
import type { DataGridColumnProps } from "../data-grid/types.ts";
import { useImport, useImportPart } from "./context.ts";

const noFilters = [] as const;

const columnsOf = ({ columns }: ImportState) => columns.map(({ field }) => ({ field }));

const drawCell =
  (key: string, blank: string): NonNullable<DataGridColumnProps<ImportRow>["cell"]> =>
  (value, row) =>
    row.problems[key] === undefined ? (
      String(value)
    ) : (
      <mark className="culmen-data-import__wrong">{String(value) || blank}</mark>
    );

export function Rows({ isOnlyProblems }: { isOnlyProblems: boolean }) {
  const { session, fields, t } = useImport();
  const matched = useImportPart(session, columnsOf);
  const count = useImportPart(session, ({ counts }) => counts.rows);
  const hasProblems = useImportPart(session, ({ counts }) => counts.wrong > 0);
  const [isWide, setIsWide] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => watchWide(root.current!, setIsWide), []);
  const columns = useMemo<readonly DataGridColumnProps<ImportRow>[]>(
    () =>
      importRowColumns(matched, fields, t, { isWide, hasProblems }).map((column) => ({
        ...column,
        ...(column.editable &&
          !column.key.startsWith("$") && { cell: drawCell(column.key, t("dataImport.blank")) }),
      })),
    [matched, fields, t, isWide, hasProblems],
  );
  return (
    <div
      className="culmen-data-import__rows"
      ref={root}
      style={{ "--culmen-data-import-rows": count } as CSSProperties}
    >
      <DataGrid
        aria-label={t("dataImport.rows")}
        source={session.rows()}
        columns={columns}
        filters={isOnlyProblems ? onlyProblems : noFilters}
        empty={t("dataImport.noProblems")}
      />
    </div>
  );
}

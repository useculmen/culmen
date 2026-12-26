import { createMemo, createSignal, onSettled } from "solid-js";
import { importRowColumns, onlyProblems, watchWide } from "@culmen/core/engines/import";
import type { ImportRow } from "@culmen/core/engines/import";
import { DataGrid, type DataGridColumnProps } from "../data-grid/data-grid.tsx";
import { useImport } from "./context.ts";

const noFilters = [] as const;

export function Rows(props: { isOnlyProblems: boolean }) {
  const { session, state, fields, t } = useImport();
  const [isWide, setIsWide] = createSignal(false);
  const hasProblems = createMemo(() => state().counts.wrong > 0);
  const matched = createMemo(() => state().columns);
  const columns = createMemo<readonly DataGridColumnProps<ImportRow>[]>(() =>
    importRowColumns(matched(), fields(), t, { isWide: isWide(), hasProblems: hasProblems() }).map(
      (column) => ({
        ...column,
        ...(column.editable &&
          !column.key.startsWith("$") && {
            cell: (value, row) =>
              row.problems[column.key] === undefined ? (
                String(value)
              ) : (
                <mark class="culmen-data-import__wrong">
                  {String(value) || t("dataImport.blank")}
                </mark>
              ),
          }),
      }),
    ),
  );
  let root!: HTMLDivElement;
  onSettled(() => watchWide(root, setIsWide));
  return (
    <div
      class="culmen-data-import__rows"
      ref={root}
      style={{ "--culmen-data-import-rows": state().counts.rows }}
    >
      <DataGrid
        aria-label={t("dataImport.rows")}
        source={session.rows()}
        columns={columns()}
        filters={props.isOnlyProblems ? onlyProblems : noFilters}
        empty={t("dataImport.noProblems")}
      />
    </div>
  );
}

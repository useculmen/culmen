"use client";

import { dataTableMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { columnValue } from "@culmen/core/data-table";
import { useId } from "react";
import { useMessages } from "../locale/locale.tsx";
import { Cell, Row } from "../table/table.tsx";
import type { TableEngine } from "./table-engine.ts";
import type { DataTableProps } from "./types.ts";

interface DataRowProps<T extends object> extends Pick<
  DataTableProps<T>,
  "columns" | "rowLabel" | "rowDetail" | "rowExpandable" | "selectable"
> {
  id: string;
  row: T;
  labelKey: string;
  width: number;
  isSelected: boolean;
  isOpen: boolean;
  engine: TableEngine<T>;
}

export function DataRow<T extends object>({
  id,
  row,
  labelKey,
  width,
  columns,
  rowLabel,
  rowDetail,
  rowExpandable,
  selectable,
  isSelected,
  isOpen,
  engine,
}: DataRowProps<T>) {
  const { t } = useMessages(dataTableMessages);
  const detail = useId();
  const canOpen = rowDetail !== undefined && (rowExpandable?.(row) ?? true);
  const label = () => rowLabel?.(row) ?? String((row as Record<string, unknown>)[labelKey]);
  return (
    <>
      <Row selected={isSelected}>
        {rowDetail && (
          <Cell className="culmen-data-table__expand-column">
            {canOpen && (
              <button
                className="culmen-data-table__expand"
                type="button"
                aria-label={t("dataTable.rowDetails", { label: label() })}
                aria-expanded={isOpen}
                aria-controls={detail}
                onClick={({ nativeEvent }) =>
                  engine.expand(id, !isOpen, changeFrom("expand-press", nativeEvent))
                }
              />
            )}
          </Cell>
        )}
        {selectable && (
          <Cell>
            <input
              className="culmen-checkbox__input culmen-data-table__select"
              type="checkbox"
              aria-label={t("dataTable.selectRow", { label: label() })}
              checked={isSelected}
              onChange={({ nativeEvent }) =>
                engine.toggleRow(id, nativeEvent, changeFrom("row-press", nativeEvent))
              }
            />
          </Cell>
        )}
        {columns.map((column) => (
          <Cell key={column.key} align={column.align} data-nowrap={column.nowrap ? "" : undefined}>
            {column.cell ? column.cell(row) : String(columnValue(row, column.key, column) ?? "")}
          </Cell>
        ))}
      </Row>
      {canOpen && (
        <Row id={detail} className="culmen-data-table__detail" hidden={!isOpen}>
          <Cell colSpan={width}>{isOpen && rowDetail(row)}</Cell>
        </Row>
      )}
    </>
  );
}

"use client";

import { dataTableMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { columnValue } from "@culmen/core/data-table";
import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import { useMessages } from "../locale/locale.tsx";
import { Cell, Row } from "../table/table.tsx";
import { FoldedRow } from "./folded-row.tsx";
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
  folded: DataTableProps<T>["columns"];
  level: number | undefined;
  hasRows: boolean;
  checked: boolean | "mixed";
  isOpen: boolean;
  engine: TableEngine<T>;
}

export function DataRow<T extends object>({
  id,
  row,
  labelKey,
  width,
  columns,
  folded,
  rowLabel,
  rowDetail,
  rowExpandable,
  selectable,
  level,
  hasRows,
  checked,
  isOpen,
  engine,
}: DataRowProps<T>) {
  const { t } = useMessages(dataTableMessages);
  const detail = useId();
  const isNested = level !== undefined;
  const hasDetail = rowDetail !== undefined && (rowExpandable?.(row) ?? true);
  const canOpen = hasDetail || hasRows || Boolean(isNested && rowExpandable?.(row));
  const box = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (box.current) box.current.indeterminate = checked === "mixed";
  });
  const label = () => rowLabel?.(row) ?? String((row as Record<string, unknown>)[labelKey]);
  const expandButton = canOpen && (
    <button
      className="culmen-data-table__expand"
      type="button"
      aria-label={t(isNested ? "dataTable.nestedRows" : "dataTable.rowDetails", {
        label: label(),
      })}
      aria-expanded={isOpen}
      aria-controls={hasDetail ? detail : undefined}
      onClick={({ nativeEvent }) =>
        engine.expand(id, !isOpen, changeFrom("expand-press", nativeEvent))
      }
    />
  );
  const content = (column: DataRowProps<T>["columns"][number]) =>
    column.cell ? column.cell(row) : String(columnValue(row, column.key, column) ?? "");
  return (
    <>
      <Row selected={checked === true}>
        {rowDetail && !isNested && (
          <Cell className="culmen-data-table__expand-column">{expandButton}</Cell>
        )}
        {selectable && (
          <Cell>
            <input
              ref={box}
              className="culmen-checkbox__input culmen-data-table__select"
              type="checkbox"
              aria-label={t("dataTable.selectRow", { label: label() })}
              checked={checked === true}
              onChange={({ currentTarget, nativeEvent }) => {
                currentTarget.indeterminate = checked === "mixed";
                engine.toggleRow(id, currentTarget.checked, changeFrom("row-press", nativeEvent));
              }}
            />
          </Cell>
        )}
        {columns.map((column, index) => (
          <Cell key={column.key} align={column.align} data-nowrap={column.nowrap ? "" : undefined}>
            {isNested && index === 0 ? (
              <div
                className="culmen-data-table__branch"
                style={{ "--data-table-level": level } as CSSProperties}
              >
                {level > 1 && (
                  <span className="culmen-visually-hidden">{t("dataTable.level", { level })}</span>
                )}
                {expandButton}
                <div className="culmen-data-table__branch-content">{content(column)}</div>
              </div>
            ) : (
              content(column)
            )}
          </Cell>
        ))}
      </Row>
      {folded.length > 0 && (
        <FoldedRow
          width={width}
          level={level}
          selected={checked === true}
          fields={folded.map((column) => ({
            key: column.key,
            header: column.header,
            nowrap: column.nowrap,
            content: content(column),
          }))}
        />
      )}
      {hasDetail && (
        <Row id={detail} className="culmen-data-table__detail" hidden={!isOpen}>
          <Cell colSpan={width}>{isOpen && rowDetail(row)}</Cell>
        </Row>
      )}
    </>
  );
}

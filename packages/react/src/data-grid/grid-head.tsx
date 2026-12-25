"use client";

import type { DataTableSort } from "@culmen/core/data-table";
import {
  columnAlign,
  hasColumnMenu,
  headerBands,
  type ColumnDrag,
} from "@culmen/core/engines/grid";
import type { CSSProperties } from "react";
import type { DataGridColumnProps } from "./types.ts";

export interface GridHeadProps<T extends object> {
  columns: readonly DataGridColumnProps<T>[];
  insets: ReadonlyMap<string, CSSProperties>;
  sort: DataTableSort | undefined;
  activeKey: string | undefined;
  canMove: boolean;
  canResize: boolean;
  menuLabel: string;
  menuKey: string | undefined;
  dragKind: ColumnDrag["kind"] | undefined;
  dragKey: string | undefined;
  dropKey: string | undefined;
  dropSide: "before" | "after" | undefined;
}

export function GridHead<T extends object>({
  columns,
  insets,
  sort,
  activeKey,
  canMove,
  canResize,
  menuLabel,
  menuKey,
  dragKind,
  dragKey,
  dropKey,
  dropSide,
}: GridHeadProps<T>) {
  const bands = headerBands(columns);
  return (
    <>
      {bands.map((line, at) => (
        <div
          key={at}
          className="culmen-data-grid__row culmen-data-grid__bands"
          role="row"
          aria-rowindex={at + 1}
        >
          {line.map(({ label, start, count, pin }) => (
            <div
              key={start}
              className="culmen-data-grid__band"
              role={label ? "columnheader" : "presentation"}
              aria-colindex={label ? start : undefined}
              aria-colspan={label ? count : undefined}
              data-pin={pin}
              style={{
                gridColumn: `${start} / span ${count}`,
                ...(pin && insets.get(columns[start - 1]!.key)),
              }}
            >
              <span className="culmen-data-grid__band-label">{label}</span>
            </div>
          ))}
        </div>
      ))}
      <div className="culmen-data-grid__row" role="row" aria-rowindex={bands.length + 1}>
        {columns.map((column, at) => {
          const { key, header, pin, sortable, resizable } = column;
          const hasMenu = hasColumnMenu(column, { move: canMove, resize: canResize });
          const dragged = dragKey === key ? dragKind : undefined;
          return (
            <div
              key={key}
              className="culmen-data-grid__header"
              role="columnheader"
              aria-colindex={at + 1}
              aria-sort={sortable ? (sort?.key === key ? sort.direction : "none") : undefined}
              tabIndex={activeKey === key ? 0 : -1}
              aria-label={hasMenu ? header : undefined}
              aria-haspopup={hasMenu ? "menu" : undefined}
              data-align={columnAlign(column)}
              data-pin={pin}
              data-moving={dragged === "move" ? "" : undefined}
              data-resizing={dragged === "resize" ? "" : undefined}
              data-drop={dropKey === key ? dropSide : undefined}
              style={insets.get(key)}
            >
              <span className="culmen-data-grid__label">{header}</span>
              {hasMenu && (
                <button
                  className="culmen-data-grid__menu"
                  type="button"
                  tabIndex={-1}
                  aria-label={menuLabel}
                  aria-expanded={menuKey === key ? "true" : undefined}
                />
              )}
              {canResize && resizable !== false && (
                <div className="culmen-data-grid__resize" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

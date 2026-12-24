"use client";

import type { DataTableSort } from "@culmen/core/data-table";
import { columnAlign, headerBands } from "@culmen/core/engines/grid";
import type { CSSProperties } from "react";
import type { DataGridColumnProps } from "./types.ts";

export interface GridHeadProps<T extends object> {
  columns: readonly DataGridColumnProps<T>[];
  insets: ReadonlyMap<string, CSSProperties>;
  sort: DataTableSort | undefined;
  activeKey: string | undefined;
}

export function GridHead<T extends object>({ columns, insets, sort, activeKey }: GridHeadProps<T>) {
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
        {columns.map((column, at) => (
          <div
            key={column.key}
            className="culmen-data-grid__header"
            role="columnheader"
            aria-colindex={at + 1}
            aria-sort={
              column.sortable ? (sort?.key === column.key ? sort.direction : "none") : undefined
            }
            tabIndex={activeKey === column.key ? 0 : -1}
            data-align={columnAlign(column)}
            data-pin={column.pin}
            style={insets.get(column.key)}
          >
            <span className="culmen-data-grid__label">{column.header}</span>
          </div>
        ))}
      </div>
    </>
  );
}

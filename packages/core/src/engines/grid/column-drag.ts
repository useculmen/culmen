import type { ChangeDetails } from "../../change.ts";
import { columnRun, withWidth, type ColumnWidths } from "../columns/arrange.ts";
import {
  dragColumnEdge,
  dragColumnHeader,
  dropSide,
  measuredWidth,
  widthsBefore,
} from "../columns/drag.ts";
import type { ColumnControls } from "./columns.ts";
import type { ColumnDrag, Grid } from "./model.ts";
import type { GridColumn } from "./view.ts";

export const shownWidths = (widths: ColumnWidths, drag: ColumnDrag | null): ColumnWidths =>
  drag?.kind === "resize" ? drag.widths : widths;

export interface ColumnDragOptions {
  can: ColumnControls;
  viewport: HTMLElement;
  headers: () => readonly HTMLElement[];
  rtl: boolean;
  change: (event: Event) => ChangeDetails;
}

export const startColumnDrag = <T extends object, C extends GridColumn<T>>(
  grid: Grid<T, C>,
  event: PointerEvent,
  { can, viewport, headers, rtl, change }: ColumnDragOptions,
): (() => void) | undefined => {
  const target = event.target as Element;
  const header = target.closest<HTMLElement>(".culmen-data-grid__header");
  const at = header ? headers().indexOf(header) : -1;
  const { columns, columnWidths } = grid.state();
  const column = columns[at];
  if (!header || !column || event.button !== 0 || !event.isPrimary) return undefined;
  if (target.closest(".culmen-data-grid__menu")) return undefined;
  const stopping = (stop: () => void) => () => {
    stop();
    grid.dragColumn(null);
  };
  const { key } = column;
  const handle = target.closest<HTMLElement>(".culmen-data-grid__resize");
  if (handle) {
    const isEnd = column.pin === "end";
    const others = isEnd ? columnWidths : widthsBefore(headers(), columns, columnWidths, key);
    const from = measuredWidth(header);
    const stop = dragColumnEdge(handle, event, {
      column,
      width: from,
      rtl: rtl !== isEnd,
      onWidth: (width) =>
        grid.dragColumn({ kind: "resize", key, widths: withWidth(others, column, width, from) }),
      onEnd: (width, up) => {
        if (width !== null) grid.resizeColumn(key, width, change(up), { from, others });
        grid.dragColumn(null);
      },
    });
    return stopping(stop);
  }
  const run = can.move ? columnRun(columns, key) : undefined;
  if (!run || run.first === run.last || event.pointerType === "touch") return undefined;
  const stop = dragColumnHeader(header, event, {
    headers,
    at,
    run,
    rtl,
    scroller: viewport,
    onStart: () => grid.dragColumn({ kind: "move", key }),
    onOver: (to) =>
      grid.dragColumn({
        kind: "move",
        key,
        ...(to !== null && { over: columns[to]!.key, side: dropSide(at, to) }),
      }),
    onEnd: (to, up) => {
      if (to !== null) grid.moveColumn(key, to, change(up));
      grid.dragColumn(null);
    },
  });
  return stopping(stop);
};

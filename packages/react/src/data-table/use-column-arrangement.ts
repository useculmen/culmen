import { columnsMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  columnActions,
  columnMovedText,
  columnResizedText,
  columnRun,
  dragColumnEdge,
  dragColumnHeader,
  dropSide,
  fitWidth,
  foldColumns,
  headersAt,
  keepColumnFocus,
  keepsColumn,
  measuredWidth,
  moveColumn,
  orderColumns,
  orderOf,
  pressesHeader,
  stepColumn,
  tableLayout,
  widthStep,
  widthsBefore,
  withWidth,
  type ColumnAction,
  type ColumnWidths,
} from "@culmen/core/engines/columns";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useKeptCallback } from "../use-kept.ts";
import type { TableEngine, TableShown } from "./table-engine.ts";

export type HeaderMark = "moving" | "before" | "after" | undefined;

interface Drag {
  kind: "move" | "resize";
  key: string;
  over?: string | undefined;
  side?: "before" | "after";
}

const isRtl = (header: HTMLElement) => getComputedStyle(header).direction === "rtl";

const paint = (header: HTMLElement, { table, columns }: ReturnType<typeof tableLayout>) => {
  const element = header.closest("table")!;
  element.style.setProperty("--culmen-data-table-width", table);
  for (const [index, column] of element
    .querySelectorAll<HTMLElement>(":scope > colgroup > col")
    .entries())
    column.style.inlineSize = columns[index] ?? "";
};

export function useColumnArrangement<T extends object>(
  { props, order, widths, hidden }: TableShown<T>,
  engine: TableEngine<T>,
  leading: number,
  isNarrow: boolean,
) {
  const { t } = useMessages(columnsMessages);
  const { columnMove = false } = props;
  const canResize = Boolean(props.columnResize) && !isNarrow;
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const ordered = useMemo(() => orderColumns(props.columns, order), [props.columns, order]);
  const visible = useMemo(
    () => ordered.filter(({ hideable, key }) => hideable === false || !hidden.includes(key)),
    [ordered, hidden],
  );
  const { kept: columns, folded } = useMemo(
    () => (isNarrow ? foldColumns(visible) : { kept: visible, folded: [] }),
    [visible, isNarrow],
  );
  const layoutOf = (sizes: ColumnWidths) => tableLayout(columns, sizes, leading);
  const placeOf = (key: string) => columns.findIndex((column) => column.key === key);
  const moved = (key: string, to: number) => moveColumn(columns, orderOf(ordered), key, to);

  const act = useKeptCallback((key: string, action: ColumnAction, button: HTMLElement) => {
    const at = placeOf(key);
    const column = columns[at];
    if (!column) return;
    const details = changeFrom("item-press");
    if (action === "move-before" || action === "move-after") {
      const step = action === "move-before" ? -1 : 1;
      const next = stepColumn(visible, orderOf(ordered), key, step, isNarrow);
      if (!next) return;
      const refocus = keepColumnFocus(button.closest<HTMLElement>(".culmen-data-table")!);
      engine.orderColumns(next, details, columnMovedText(orderColumns(visible, next), key, t));
      if (!button.isConnected) refocus();
      return;
    }
    const from = measuredWidth(button.closest("th")!);
    const step = action === "wider" ? widthStep : -widthStep;
    const to = action === "reset-width" ? null : fitWidth(column, from + step, from);
    engine.sizeColumns(
      withWidth(widths, column, to, from),
      details,
      columnResizedText(column, step < 0, to, t),
    );
  });

  const startMove = useKeptCallback((key: string, header: HTMLElement, down: PointerEvent) => {
    if (!columnMove || stop.current || !pressesHeader(header, down)) return;
    const run = columnRun(columns, key);
    if (!run || run.first === run.last) return;
    const at = placeOf(key);
    stop.current = dragColumnHeader(header, down, {
      headers: () => headersAt(header, leading),
      at,
      run,
      rtl: isRtl(header),
      scroller: header.closest<HTMLElement>(".culmen-data-table__scroll")!,
      onStart: () => setDrag({ kind: "move", key }),
      onOver: (to) =>
        setDrag(
          to === null
            ? { kind: "move", key }
            : { kind: "move", key, over: columns[to]?.key, side: dropSide(at, to) },
        ),
      onEnd: (to, event) => {
        stop.current = null;
        setDrag(null);
        const next = to === null ? undefined : moved(key, to);
        if (next && (!isNarrow || keepsColumn(visible, next, key)))
          engine.orderColumns(next, changeFrom("drag", event));
      },
    });
  });

  const startResize = useKeptCallback((key: string, handle: HTMLElement, down: PointerEvent) => {
    const column = columns[placeOf(key)];
    if (down.button !== 0 || stop.current || !column) return;
    const header = handle.closest("th")!;
    const from = measuredWidth(header);
    const before = widthsBefore(headersAt(header, leading), columns, widths, key);
    setDrag({ kind: "resize", key });
    stop.current = dragColumnEdge(handle, down, {
      column,
      width: from,
      rtl: isRtl(header),
      onWidth: (width) => paint(header, layoutOf(withWidth(before, column, width, from))),
      onEnd: (width, event) => {
        stop.current = null;
        setDrag(null);
        const shown =
          width === null
            ? { widths }
            : engine.sizeColumns(withWidth(before, column, width, from), changeFrom("drag", event));
        paint(header, layoutOf(shown.widths));
      },
    });
  });

  const resetWidth = useKeptCallback((key: string, event: Event) => {
    const column = columns[placeOf(key)];
    if (column && widths[key] !== undefined)
      engine.sizeColumns(withWidth(widths, column, null), changeFrom("reset-press", event));
  });

  return {
    ordered,
    visible,
    columns,
    folded,
    canResize,
    layout: canResize ? layoutOf(widths) : undefined,
    markOf: (key: string): HeaderMark =>
      drag?.kind !== "move"
        ? undefined
        : drag.key === key
          ? "moving"
          : drag.over === key
            ? drag.side
            : undefined,
    isResizing: (key: string) => drag?.kind === "resize" && drag.key === key,
    itemsOf: (key: string) =>
      columnActions(visible, key, widths, {
        move: columnMove,
        resize: canResize,
        folds: isNarrow,
      }),
    act,
    startMove,
    startResize,
    resetWidth,
  };
}

import { columnsMessages, type ChangeDetails } from "@culmen/core";
import {
  columnActions,
  columnMenuChoices,
  columnMovedText,
  columnResizedText,
  columnRun,
  dragColumnEdge,
  dragColumnHeader,
  dropSide,
  fitWidth,
  headersAt,
  measuredWidth,
  moveColumn,
  orderColumns,
  orderOf,
  pressesHeader,
  tableLayout,
  widthStep,
  widthsBefore,
  withWidth,
  type ColumnAction,
  type ColumnWidths,
} from "@culmen/core/engines/columns";
import { createMemo, createSignal, onCleanup, untrack, type Accessor } from "solid-js";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import type { MenuAction } from "../menu/action-menu.tsx";
import type { DataTableColumnProps, DataTableProps } from "./data-table.tsx";

interface Moving {
  key: string;
  over: string | null;
  side: "before" | "after";
}

const isRtl = (header: HTMLElement) => getComputedStyle(header).direction === "rtl";

export type ColumnArrangement = ReturnType<typeof createColumnArrangement<object>>;

export function createColumnArrangement<T extends object>(
  props: DataTableProps<T>,
  given: {
    columns: Accessor<readonly DataTableColumnProps<T>[]>;
    hidden: Accessor<readonly string[]>;
    leading: Accessor<number>;
    say: (text: string) => void;
  },
) {
  const { t } = useMessages(columnsMessages);
  const [ownOrder, setOwnOrder] = createSignal(untrack(() => props.defaultColumnOrder));
  const [ownWidths, setOwnWidths] = createSignal<ColumnWidths>(
    untrack(() => props.defaultColumnWidths ?? {}),
  );
  const [dragged, setDragged] = createSignal<ColumnWidths | null>(null);
  const [resizing, setResizing] = createSignal<string | null>(null);
  const [moving, setMoving] = createSignal<Moving | null>(null);

  const ordered = createMemo(() => orderColumns(given.columns(), props.columnOrder ?? ownOrder()));
  const shown = createMemo(() =>
    ordered().filter((entry) => entry.hideable === false || !given.hidden().includes(entry.key)),
  );
  const widths = () => dragged() ?? props.columnWidths ?? ownWidths();
  const layout = createMemo(() =>
    props.columnResize ? tableLayout(shown(), widths(), given.leading()) : null,
  );
  const placeOf = (key: string) => shown().findIndex((column) => column.key === key);

  let stop: (() => void) | undefined;
  onCleanup(() => stop?.());

  const move = (key: string, to: number, details: ChangeDetails) => {
    const next = moveColumn(shown(), orderOf(ordered()), key, to);
    if (!next) return undefined;
    props.onColumnOrderChange?.(next, details);
    if (details.canceled) return undefined;
    setOwnOrder(next);
    return next;
  };

  const resize = (next: Record<string, number>, details: ChangeDetails) => {
    props.onColumnWidthsChange?.(next, details);
    if (details.canceled) return false;
    setOwnWidths(next);
    return true;
  };

  const act = (key: string, action: ColumnAction, button: HTMLElement) => {
    const at = placeOf(key);
    const column = shown()[at];
    if (!column) return;
    const details = changeFrom("item-press");
    if (action === "move-before" || action === "move-after") {
      const next = move(key, action === "move-before" ? at - 1 : at + 1, details);
      if (next) given.say(columnMovedText(orderColumns(shown(), next), key, t));
      return;
    }
    const from = measuredWidth(button.closest("th")!);
    const step = action === "wider" ? widthStep : -widthStep;
    const to = action === "reset-width" ? null : fitWidth(column, from + step, from);
    if (resize(withWidth(widths(), column, to, from), details))
      given.say(columnResizedText(column, step < 0, to, t));
  };

  return {
    ordered,
    shown,
    widths,
    layout,
    resizing,
    dropOn: (key: string) => {
      const drag = moving();
      return drag?.over === key ? drag.side : undefined;
    },
    isMoving: (key: string) => moving()?.key === key,
    canResize: (key: string) =>
      Boolean(props.columnResize) && shown()[placeOf(key)]?.resizable !== false,
    optionsLabel: (header: string) => t("columns.optionsFor", { column: header }),
    items: (key: string, rtl = false): MenuAction[] =>
      columnMenuChoices(
        columnActions(shown(), key, widths(), {
          move: Boolean(props.columnMove),
          resize: Boolean(props.columnResize),
        }),
        rtl,
      ).map(({ id, label, disabled }) => ({
        id,
        label: t(label),
        disabled,
        onSelect: (_, button) => act(key, id, button),
      })),
    startMove: (key: string, header: HTMLElement, down: PointerEvent) => {
      if (!props.columnMove || stop || !pressesHeader(header, down)) return;
      const run = columnRun(shown(), key);
      if (!run || run.first === run.last) return;
      const at = placeOf(key);
      stop = dragColumnHeader(header, down, {
        headers: () => headersAt(header, given.leading()),
        at,
        run,
        rtl: isRtl(header),
        scroller: header.closest<HTMLElement>(".culmen-data-table__scroll")!,
        onStart: () => setMoving({ key, over: null, side: "before" }),
        onOver: (to) =>
          setMoving({
            key,
            over: to === null ? null : (shown()[to]?.key ?? null),
            side: dropSide(at, to ?? at),
          }),
        onEnd: (to, event) => {
          stop = undefined;
          setMoving(null);
          if (to !== null) move(key, to, changeFrom("drag", event));
        },
      });
    },
    startResize: (key: string, handle: HTMLElement, down: PointerEvent) => {
      const column = shown()[placeOf(key)];
      if (down.button !== 0 || stop || !column) return;
      const header = handle.closest("th")!;
      const from = measuredWidth(header);
      const headers = headersAt(header, given.leading());
      const before = widthsBefore(headers, shown(), widths(), key);
      setResizing(key);
      stop = dragColumnEdge(handle, down, {
        column,
        width: from,
        rtl: isRtl(header),
        onWidth: (width) => setDragged(withWidth(before, column, width, from)),
        onEnd: (width, event) => {
          stop = undefined;
          setResizing(null);
          setDragged(null);
          if (width !== null)
            resize(withWidth(before, column, width, from), changeFrom("drag", event));
        },
      });
    },
    resetWidth: (key: string, event: Event) => {
      const column = shown()[placeOf(key)];
      if (column && widths()[key] !== undefined)
        resize(withWidth(widths(), column, null), changeFrom("reset-press", event));
    },
  };
}

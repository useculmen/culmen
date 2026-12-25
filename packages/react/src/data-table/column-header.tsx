"use client";

import { columnsMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { ariaSort, type SortDirection } from "@culmen/core/data-table";
import {
  columnMenuChoices,
  type ColumnAction,
  type ColumnChoice,
} from "@culmen/core/engines/columns";
import { useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { Header } from "../table/table.tsx";
import type { HeaderMark } from "./use-column-arrangement.ts";

interface ColumnHeaderProps {
  id: string;
  header: string;
  align: "start" | "end" | undefined;
  nowrap: boolean;
  sortable: boolean;
  direction: SortDirection | undefined;
  hasTools: boolean;
  canMove: boolean;
  canResize: boolean;
  mark: HeaderMark;
  isResizing: boolean;
  items: readonly ColumnChoice[];
  onSort: (key: string, details: ReturnType<typeof changeFrom>) => void;
  onAction: (key: string, action: ColumnAction, button: HTMLElement) => void;
  onMoveStart: (key: string, header: HTMLElement, down: PointerEvent) => void;
  onResizeStart: (key: string, handle: HTMLElement, down: PointerEvent) => void;
  onReset: (key: string, event: Event) => void;
}

export function ColumnHeader({
  id,
  header,
  align,
  nowrap,
  sortable,
  direction,
  hasTools,
  canMove,
  canResize,
  mark,
  isResizing,
  items,
  onSort,
  onAction,
  onMoveStart,
  onResizeStart,
  onReset,
}: ColumnHeaderProps) {
  const { t } = useMessages(columnsMessages);
  const [rtl, setRtl] = useState(false);
  const readDirection = ({ currentTarget }: { currentTarget: Element }) =>
    setRtl(getComputedStyle(currentTarget).direction === "rtl");
  const text = hasTools ? <span className="culmen-data-table__label">{header}</span> : header;
  return (
    <Header
      align={align}
      aria-label={hasTools ? header : undefined}
      data-nowrap={nowrap ? "" : undefined}
      data-movable={canMove ? "" : undefined}
      data-moving={mark === "moving" ? "" : undefined}
      data-drop={mark === "moving" ? undefined : mark}
      data-resizing={isResizing ? "" : undefined}
      aria-sort={sortable ? (direction ?? ariaSort(false)) : undefined}
      onPointerDown={
        canMove
          ? ({ currentTarget, nativeEvent }) => onMoveStart(id, currentTarget, nativeEvent)
          : undefined
      }
    >
      {sortable ? (
        <button
          className="culmen-data-table__sort"
          type="button"
          data-direction={direction}
          onClick={({ nativeEvent }) => onSort(id, changeFrom("sort-press", nativeEvent))}
        >
          {text}
        </button>
      ) : (
        text
      )}
      {items.length > 0 && (
        <ActionMenu
          className="culmen-data-table__column-options"
          aria-label={t("columns.optionsFor", { column: header })}
          items={columnMenuChoices(items, rtl).map((item) => ({
            ...item,
            label: t(item.label),
            onSelect: (_, button) => onAction(id, item.id, button),
          }))}
          onPointerDown={readDirection}
          onFocus={readDirection}
        />
      )}
      {canResize && (
        <span
          className="culmen-data-table__resize"
          aria-hidden="true"
          onPointerDown={({ currentTarget, nativeEvent }) =>
            onResizeStart(id, currentTarget, nativeEvent)
          }
          onDoubleClick={({ nativeEvent }) => onReset(id, nativeEvent)}
        />
      )}
    </Header>
  );
}

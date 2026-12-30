"use client";

import { isSafeUrl } from "@culmen/core";
import {
  cellStatus,
  cellValue,
  columnAlign,
  peopleInCell,
  type CellDraft,
  type CellStatus,
  type GridColumn,
  type GridRow,
  type RowPeople,
} from "@culmen/core/engines/grid";
import type { StagedChange } from "@culmen/core/engines/operate";
import { memo, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { DataGridColumnProps } from "./types.ts";

type CellText = <T extends object>(column: GridColumn<T>, value: unknown, row: T) => string;

const isDrawnByCell = <T extends object>({ cell, href }: DataGridColumnProps<T>) =>
  cell !== undefined || href !== undefined;

const shownValue = <T extends object>(
  column: GridColumn<T>,
  row: GridRow<T>,
  drafts: ReadonlyMap<string, CellDraft> | undefined,
  staged: ReadonlyMap<string, StagedChange> | undefined,
) => {
  const draft = drafts?.get(column.key);
  if (draft) return draft.value;
  const proposed = staged?.get(column.key);
  return proposed ? proposed.after : cellValue(column, row.data);
};

interface RowTexts {
  columns: readonly object[];
  texts: readonly (string | null)[];
}

const writeTexts = (line: Element, { columns, texts }: RowTexts, last: RowTexts | null) => {
  const drawn = last?.columns === columns ? last.texts : [];
  let cell = line.firstElementChild;
  for (const [at, text] of texts.entries()) {
    if (text !== null && text !== drawn[at]) {
      const node = cell!.firstChild as Text | null;
      if (node) node.data = text;
      else cell!.textContent = text;
    }
    cell = cell!.nextElementSibling;
  }
};

interface ContentProps<T extends object> {
  column: DataGridColumnProps<T>;
  row: GridRow<T>;
  value: unknown;
  textOf: CellText;
}

function Content<T extends object>({ column, row, value, textOf }: ContentProps<T>) {
  const drawn = column.cell ? column.cell(value, row.data) : textOf(column, value, row.data);
  const target = column.href?.(row.data);
  const link = typeof target === "string" ? { href: target } : target;
  return link && isSafeUrl(link.href) ? (
    <a {...link} className="culmen-data-grid__link" tabIndex={-1} draggable="false">
      {drawn}
    </a>
  ) : (
    drawn
  );
}

interface CellProps<T extends object> {
  at: number;
  column: DataGridColumnProps<T>;
  row: GridRow<T> | undefined;
  value: unknown;
  textOf: CellText;
  style: CSSProperties | undefined;
  status: CellStatus | undefined;
  messageId: string | undefined;
  isLocked: boolean;
  isActive: boolean;
  isSelected: boolean;
  isReferred: boolean;
  names: string | undefined;
  hue: string | undefined;
  description: string | undefined;
}

function CellView<T extends object>({
  at,
  column,
  row,
  value,
  textOf,
  style,
  status,
  messageId,
  isLocked,
  isActive,
  isSelected,
  isReferred,
  names,
  hue,
  description,
}: CellProps<T>) {
  return (
    <div
      className="culmen-data-grid__cell"
      role="gridcell"
      aria-colindex={at + 1}
      aria-readonly={isLocked ? "true" : undefined}
      aria-invalid={status === "rejected" || status === "conflict" ? "true" : undefined}
      aria-describedby={messageId}
      tabIndex={isActive ? 0 : -1}
      data-align={columnAlign(column)}
      aria-description={description}
      data-people={names}
      data-pin={column.pin}
      data-status={status}
      data-referred={isReferred ? "" : undefined}
      aria-selected={isSelected ? "true" : undefined}
      style={
        hue === undefined
          ? style
          : ({ ...style, "--culmen-data-grid-person": hue } as CSSProperties)
      }
    >
      {row && <Content column={column} row={row} value={value} textOf={textOf} />}
    </div>
  );
}

const Cell = memo(CellView) as typeof CellView;

interface Marks {
  drafts: ReadonlyMap<string, CellDraft> | undefined;
  staged: ReadonlyMap<string, StagedChange> | undefined;
  activeKey: string | undefined;
  messageId: string | undefined;
  selectedFrom: number;
  selectedTo: number;
  isReferred: boolean;
  referredColumns: readonly string[] | null | undefined;
  others: RowPeople | undefined;
  describe: (names: string) => string;
}

interface CellsProps<T extends object> extends Marks {
  columns: readonly DataGridColumnProps<T>[];
  insets: ReadonlyMap<string, CSSProperties>;
  row: GridRow<T> | undefined;
  locked: string;
  textOf: CellText;
}

function CellsView<T extends object>({
  columns,
  insets,
  row,
  locked,
  drafts,
  staged,
  activeKey,
  messageId,
  selectedFrom,
  selectedTo,
  isReferred,
  referredColumns,
  others,
  describe,
  textOf,
}: CellsProps<T>) {
  const cells = columns.map((column, at) => {
    const drawnRow = isDrawnByCell(column) ? row : undefined;
    const isActive = activeKey === column.key;
    const here = peopleInCell(others, column.key);
    return (
      <Cell
        key={`${isDrawnByCell(column) ? "drawn" : "text"}-${column.key}`}
        at={at}
        column={column}
        row={drawnRow}
        value={drawnRow && shownValue(column, drawnRow, drafts, staged)}
        textOf={textOf}
        style={insets.get(column.key)}
        status={cellStatus(drafts, column.key, staged?.get(column.key))}
        messageId={isActive ? messageId : undefined}
        isLocked={locked[at] === "1"}
        isActive={isActive}
        isSelected={at >= selectedFrom && at <= selectedTo}
        isReferred={isReferred && (referredColumns?.includes(column.key) ?? true)}
        names={here?.names}
        hue={here?.hue}
        description={here && describe(here.names)}
      />
    );
  });
  return <>{cells}</>;
}

const Cells = memo(CellsView) as typeof CellsView;

export interface LineProps<T extends object> extends Marks {
  columns: readonly DataGridColumnProps<T>[];
  insets: ReadonlyMap<string, CSSProperties>;
  row: GridRow<T> | undefined;
  rowIndex: number;
  isEditable: (column: DataGridColumnProps<T>, row: T) => boolean;
  textOf: CellText;
}

export function Line<T extends object>({
  columns,
  insets,
  row,
  rowIndex,
  isEditable,
  textOf,
  ...marks
}: LineProps<T>) {
  const { drafts, staged } = marks;
  const line = useRef<HTMLDivElement>(null);
  const written = useRef<RowTexts>(null);
  const texts = columns.map((column) => {
    if (isDrawnByCell(column)) return null;
    return row ? textOf(column, shownValue(column, row, drafts, staged), row.data) : "";
  });
  useLayoutEffect(() => {
    const next = { columns, texts };
    writeTexts(line.current!, next, written.current);
    written.current = next;
  });
  const outline = row?.outline;
  return (
    <div
      ref={line}
      className="culmen-data-grid__row"
      role="row"
      aria-rowindex={rowIndex}
      aria-level={outline?.level}
      aria-expanded={outline?.isOpen}
      data-total={outline?.isTotal ? "" : undefined}
      data-loading={row ? undefined : ""}
      style={
        outline?.level === undefined
          ? undefined
          : ({ "--culmen-data-grid-level": String(outline.level) } as CSSProperties)
      }
    >
      <Cells
        {...marks}
        columns={columns}
        insets={insets}
        row={columns.some(isDrawnByCell) ? row : undefined}
        locked={columns
          .map((column) => (row && !isEditable(column, row.data) ? "1" : "0"))
          .join("")}
        textOf={textOf}
      />
    </div>
  );
}

export interface GroupLineProps {
  rowIndex: number;
  columnCount: number;
  label: string;
  count: string | undefined;
  isOpen: boolean;
  isActive: boolean;
}

export function GroupLine({
  rowIndex,
  columnCount,
  label,
  count,
  isOpen,
  isActive,
}: GroupLineProps) {
  return (
    <div
      className="culmen-data-grid__row culmen-data-grid__group"
      role="row"
      aria-rowindex={rowIndex}
    >
      <div
        className="culmen-data-grid__group-label"
        role="gridcell"
        aria-colindex={1}
        aria-colspan={columnCount}
        aria-expanded={isOpen}
        tabIndex={isActive ? 0 : -1}
      >
        {label}
        {count !== undefined && <span className="culmen-data-grid__group-count">{count}</span>}
      </div>
    </div>
  );
}

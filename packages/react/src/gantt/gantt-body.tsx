"use client";

import { ganttMessages } from "@culmen/core";
import {
  activeGanttCell,
  createGanttText,
  isLate,
  rowsInWindow,
  waitsOf,
  type DaySpan,
  type GanttColumn,
  type GanttTask,
} from "@culmen/core/engines/time";
import { memo, useLayoutEffect } from "react";
import { useMessages } from "../locale/locale.tsx";
import { GanttRow, type GanttActions } from "./gantt-row.tsx";
import {
  sameProps,
  useGanttState,
  usePreview,
  useRange,
  type GanttChart,
  type GanttHandle,
  type GanttPlanView,
} from "./gantt-state.ts";

export interface GanttBodyActions extends GanttActions {
  keepScroll: (drawn: string) => void;
  keepFocus: (task: string, column: GanttColumn) => void;
}

interface BodyProps<T extends GanttTask> {
  chart: GanttChart;
  view: GanttPlanView<T>;
  handle: GanttHandle;
  actions: GanttBodyActions;
  collapsed: ReadonlySet<string>;
  editable: boolean | ((task: T) => boolean);
  critical: boolean;
}

const Row = memo(GanttRow, sameProps);

const isSameSpan = (before: DaySpan | undefined, after: DaySpan | undefined) =>
  before?.start === after?.start && before?.end === after?.end;

export function GanttBody<T extends GanttTask>({
  chart,
  view,
  handle,
  actions,
  collapsed,
  editable,
  critical,
}: BodyProps<T>) {
  const { t, locale } = useMessages(ganttMessages);
  const text = createGanttText(t, locale);
  const { moves, rows, shown, today } = view;
  const { plan } = moves;
  const preview = usePreview(chart, moves);
  const range = useRange(chart, view);
  const cell = useGanttState(chart, (state) => state.cell);
  const before = useGanttState(chart, (state) => state.before);
  const firstRow = useGanttState(chart, (state) => state.window.firstRow);
  const rowCount = useGanttState(chart, (state) => state.window.rowCount);

  const active = activeGanttCell(plan, shown, cell, before);
  const { task, column, at } = active ?? {};
  const allIds = rows.map((row) => row.task.id);
  const ids = rowsInWindow(allIds, { firstRow, rowCount }, active);
  const drawn = JSON.stringify(ids);

  useLayoutEffect(() => {
    const { store } = chart;
    const last = store.get().before;
    if (task === undefined || at === undefined || !last) return;
    if (last.task !== task || last.at !== at) store.set({ before: { task, at } });
  }, [chart, task, at]);
  useLayoutEffect(() => actions.keepScroll(drawn), [actions, drawn]);
  useLayoutEffect(() => {
    if (task !== undefined && column !== undefined) actions.keepFocus(task, column);
  }, [actions, task, column]);

  return (
    <div className="culmen-gantt__body" role="rowgroup">
      {ids.map((id) => {
        const base = plan.row(id)!;
        const row = preview?.plan.row(id) ?? base;
        const { span, milestone } = row;
        const isParent = row.children.length > 0;
        const isChanged = preview?.changed.has(id) ?? false;
        const late = isLate(row, today);
        const waits = waitsOf(plan, row);
        const isMovable = typeof editable === "function" ? editable(row.task) : editable;
        const was = isChanged && !isSameSpan(base.span, span) ? base.span : undefined;
        const moved = was ? t("gantt.was", { when: text.when(was) }) : t("gantt.inside");
        const note = text.note(plan, row, late);
        return (
          <Row
            key={id}
            handle={handle}
            actions={actions}
            id={id}
            index={shown.get(id)!}
            depth={row.depth}
            label={row.task.label}
            isParent={isParent}
            isClosed={isParent && collapsed.has(id)}
            isChanged={isChanged}
            dates={text.when(span)}
            brief={text.brief(
              plan,
              row,
              waits.map((wait) => wait.id),
            )}
            note={isChanged ? `${moved}, ${note}` : note}
            waits={waits}
            active={task === id ? column : undefined}
            ghost={was && { start: was.start - range.start, end: was.end - range.start }}
            bar={
              span && {
                start: span.start - range.start,
                size: span.end - span.start,
                kind: milestone ? "milestone" : isParent ? "group" : "task",
                isDanger: late || row.startsBeforeEndOf.length > 0,
                isCritical: critical && row.critical,
                isChanged,
                isResizable: isMovable && !milestone && !isParent,
                progress: row.task.progress ?? 0,
              }
            }
          />
        );
      })}
    </div>
  );
}

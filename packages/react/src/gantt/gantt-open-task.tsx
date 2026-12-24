"use client";

import { ganttMessages } from "@culmen/core";
import {
  createGanttText,
  isLate,
  waitsOf,
  type GanttTask,
  type TaskMoveRequest,
} from "@culmen/core/engines/time";
import { useEffect } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useGanttState, type GanttChart, type GanttPlanView } from "./gantt-state.ts";
import type { GanttProps } from "./types.ts";

interface OpenTaskProps<T extends GanttTask> {
  chart: GanttChart;
  view: GanttPlanView<T>;
  editable: boolean | ((task: T) => boolean);
  content: GanttProps<T>["children"];
  onVisit: (task: string, from: string) => void;
  onMove: (request: TaskMoveRequest, event: Event) => string | undefined;
  returnTo: () => HTMLElement | undefined;
}

export function GanttOpenTask<T extends GanttTask>({
  chart,
  view: { moves, today },
  editable,
  content,
  onVisit,
  onMove,
  returnTo,
}: OpenTaskProps<T>) {
  const { store } = chart;
  const { t, locale } = useMessages(ganttMessages);
  const opened = useGanttState(chart, (state) => state.opened);
  const editor = useGanttState(chart, (state) => state.editor);
  const row = opened ? moves.plan.row(opened.task) : undefined;
  const isGone = opened !== null && row === undefined;
  useEffect(() => {
    if (isGone) store.set({ opened: null });
  }, [store, isGone]);
  if (!opened || !editor || !row) return null;

  const { task } = row;
  const text = createGanttText(t, locale);
  return (
    <editor.GanttEditor
      key={task.id}
      row={row}
      when={text.when(row.span)}
      note={text.note(moves.plan, row, isLate(row, today))}
      waits={waitsOf(moves.plan, row)}
      onVisit={(id) => onVisit(id, task.id)}
      endFrom={(start) => moves.endFrom(task.id, start)}
      workday={moves.workday}
      anchor={opened.anchor}
      returnTo={returnTo}
      editable={typeof editable === "function" ? editable(task) : editable}
      onMove={onMove}
      onClose={() => {
        if (store.get().opened?.task === task.id) store.set({ opened: null });
      }}
    >
      {(close) => content?.(task, { close })}
    </editor.GanttEditor>
  );
}

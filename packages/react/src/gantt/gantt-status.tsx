"use client";

import { ganttMessages } from "@culmen/core";
import {
  createGanttText,
  type GanttTask,
  type TaskMoves,
  type TaskPreview,
} from "@culmen/core/engines/time";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldPress } from "../moving.ts";
import { movingIn, useGanttState, usePreview, type GanttChart } from "./gantt-state.ts";

interface AllProps<T extends GanttTask> {
  moves: TaskMoves<T>;
  preview: TaskPreview<T>;
}

function AllTasks<T extends GanttTask>({ moves, preview }: AllProps<T>) {
  const { t, locale } = useMessages(ganttMessages);
  const [isOpen, setOpen] = useState(false);
  const { when } = createGanttText(t, locale);
  return (
    <details className="culmen-gantt__all" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{t("gantt.all", { count: preview.moves.length })}</summary>
      {isOpen && (
        <ul className="culmen-gantt__list" tabIndex={0}>
          {preview.moves.map((task) => (
            <li key={task}>
              {moves.plan.row(task)?.task.label}, {when(preview.plan.row(task)?.span)}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

export interface GanttStatusProps<T extends GanttTask> {
  chart: GanttChart;
  moves: TaskMoves<T>;
  bindConfirm: (button: HTMLButtonElement | null) => void;
  answer: (confirmed: boolean, event: MouseEvent | KeyboardEvent) => void;
  dropQuestion: (hasFocus: boolean) => void;
}

export function GanttStatus<T extends GanttTask>({
  chart,
  moves,
  bindConfirm,
  answer,
  dropQuestion,
}: GanttStatusProps<T>) {
  const { store } = chart;
  const { t, locale } = useMessages(ganttMessages);
  const text = createGanttText(t, locale);
  const problem = useGanttState(chart, (state) => state.problem);
  const asked = useGanttState(chart, (state) => state.asked);
  const saving = useGanttState(chart, (state) => state.saving);
  const isMoving = useSyncExternalStore(
    chart.subscribe,
    () => movingIn(chart, moves.tasks) !== null,
    () => false,
  );
  const preview = usePreview(chart, moves);
  const hasFocus = useRef(false);

  useEffect(() => {
    if (!saving) return undefined;
    const release = () => store.set({ saving: null });
    if (saving.from !== moves.tasks) {
      release();
      return undefined;
    }
    const timer = setTimeout(release, 1000);
    return () => clearTimeout(timer);
  }, [store, saving, moves.tasks]);

  const others = preview?.others.length ?? 0;
  const isStale = asked !== null && others === 0;
  useEffect(() => {
    if (isStale) dropQuestion(hasFocus.current);
  }, [isStale, dropQuestion]);

  const isAsking = asked !== null;
  const isSaved = saving !== null && !isAsking && !isMoving;
  const said = problem
    ? text.blocked(moves.plan, problem)
    : !preview || others === 0 || isSaved
      ? undefined
      : isAsking
        ? text.question(moves.plan, preview)
        : text.alsoMoves(moves.plan, preview.others);
  if (said === undefined) return null;
  return (
    <div
      className="culmen-gantt__status"
      role="group"
      aria-label={said}
      data-tone={problem ? "danger" : undefined}
      onFocus={() => {
        hasFocus.current = true;
      }}
      onBlur={({ target }) =>
        queueMicrotask(() => {
          if (target.isConnected) hasFocus.current = false;
        })
      }
      onKeyDown={(event) => {
        ignoreHeldPress(event);
        if (event.key !== "Escape" || !isAsking) return;
        event.stopPropagation();
        answer(false, event);
      }}
    >
      <span className="culmen-gantt__message">{said}</span>
      {isAsking && (
        <>
          <Button size="sm" ref={bindConfirm} onClick={(event) => answer(true, event)}>
            {t("gantt.confirm", { count: preview?.moves.length ?? 0 })}
          </Button>
          <Button size="sm" variant="ghost" onClick={(event) => answer(false, event)}>
            {t("gantt.keep")}
          </Button>
          {preview && others > 3 && <AllTasks moves={moves} preview={preview} />}
        </>
      )}
    </div>
  );
}

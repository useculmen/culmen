import type { SpanShift } from "../time-primitive/index.ts";
import { createWorkDays, dateOfDay, dayOf, type DaySpan, type WorkCalendar } from "./days.ts";
import { planTasks, type PlannedTask, type TaskMoveResult, type TaskPlan } from "./task-plan.ts";
import type { GanttTask, TaskMoveRequest } from "./tasks.ts";

export interface TaskBlock {
  task: string;
  by: readonly string[];
}

export interface TaskPreview<T extends GanttTask> {
  task: string;
  others: readonly string[];
  moves: readonly string[];
  changed: ReadonlySet<string>;
  plan: TaskPlan<T>;
}

export interface TaskMoves<T extends GanttTask> {
  tasks: readonly T[];
  plan: TaskPlan<T>;
  works: (day: number) => boolean;
  request: (task: string, shift: SpanShift) => TaskMoveRequest | undefined;
  result: (request: TaskMoveRequest | undefined) => TaskMoveResult<T> | undefined;
  others: (request: TaskMoveRequest) => readonly string[];
  preview: (request: TaskMoveRequest | undefined) => TaskPreview<T> | undefined;
  fit: (
    task: string,
    shift: SpanShift,
    from: SpanShift,
    by: "pointer" | "key",
  ) => { shift: SpanShift } | { blocked: TaskBlock } | undefined;
  endFrom: (task: string, start: string) => string | undefined;
  workday: (date: string, side: "start" | "end") => string;
}

const still: SpanShift = { across: 0, start: 0, end: 0 };

const keyOf = ({ task, start, end }: TaskMoveRequest) => JSON.stringify([task, start, end]);

const keepLast = <T>(make: (request: TaskMoveRequest) => T) => {
  let last: { key: string; value: T } | undefined;
  return (request: TaskMoveRequest): T => {
    const key = keyOf(request);
    if (last?.key !== key) last = { key, value: make(request) };
    return last.value;
  };
};

export const createTaskMoves = <T extends GanttTask>(
  tasks: readonly T[],
  calendar?: WorkCalendar,
): TaskMoves<T> => {
  const plan = planTasks(tasks, calendar);
  const work = createWorkDays(calendar);

  const request = (task: string, { start, end }: SpanShift): TaskMoveRequest | undefined => {
    const row = plan.row(task);
    if (!row?.span) return undefined;
    const { span, milestone, children } = row;
    if (milestone || children.length > 0 || (start === 0 && end === 0))
      return { task, start: dateOfDay(span.start + start) };
    return {
      task,
      ...(start !== 0 && { start: dateOfDay(span.start + start) }),
      end: dateOfDay(span.end - 1 + end),
    };
  };

  const known = keepLast((wanted) => plan.move(wanted));
  const result = (wanted: TaskMoveRequest | undefined) => wanted && known(wanted);

  const under = (task: string): Set<string> => {
    const all = new Set([task]);
    for (const entry of all) for (const child of plan.row(entry)?.children ?? []) all.add(child);
    return all;
  };
  const others = (wanted: TaskMoveRequest) => {
    const found = known(wanted);
    if (found?.status !== "moved") return [];
    const own = under(wanted.task);
    return found.move.changes.map(({ task }) => task).filter((task) => !own.has(task));
  };

  const shown = keepLast((wanted): TaskPreview<T> | undefined => {
    const found = known(wanted);
    if (found?.status !== "moved") return undefined;
    const moves = found.move.changes.map(({ task }) => task);
    const changed = new Set<string>();
    for (const task of moves) {
      let at: string | undefined = task;
      while (at !== undefined && !changed.has(at)) {
        changed.add(at);
        at = plan.row(at)?.task.parent;
      }
    }
    return {
      task: wanted.task,
      others: others(wanted),
      moves,
      changed,
      plan: planTasks(found.tasks, calendar),
    };
  });

  return {
    tasks,
    plan,
    works: work.works,
    request,
    result,
    others,
    preview: (wanted) => wanted && shown(wanted),
    fit: (task, shift, from, by) => {
      const row = plan.row(task);
      if (!row?.span) return undefined;
      if (shift.start === 0 && shift.end === 0) return { shift: still };
      const { span } = row;
      const isPlaced = row.milestone || row.children.length > 0;
      const resizes = by === "key" ? shift.start === from.start : shift.start !== shift.end;
      if (resizes && isPlaced) return undefined;
      const outcome = (at: SpanShift) => {
        const found = result(request(task, at));
        return found?.status === "moved" ? JSON.stringify(found.move.changes) : "";
      };
      const step = Math.sign(shift.start - from.start || shift.end - from.end);
      const before = by === "key" ? outcome(from) : undefined;
      const kept = by === "key" ? from : still;
      const length = Math.max(work.between(span.start + kept.start, span.end + kept.end), 1);
      const place = (at: SpanShift): SpanShift => {
        if (resizes || isPlaced) return { ...at, across: 0 };
        const wanted = span.start + at.start;
        const start = by === "key" && step < 0 ? work.onOrBefore(wanted) : work.onOrAfter(wanted);
        return {
          across: 0,
          start: start - span.start,
          end: work.endAfter(start, length) - span.end,
        };
      };
      let next = place(shift);
      for (let tries = 0; tries < 31; tries += 1) {
        if (span.start + next.start >= span.end + next.end) return undefined;
        const found = result(request(task, next));
        if (found?.status === "blocked") return { blocked: { task, by: found.by } };
        if (before === undefined || outcome(next) !== before) break;
        next = place({
          across: 0,
          start: next.start + (resizes ? 0 : step),
          end: next.end + step,
        });
      }
      return { shift: next };
    },
    endFrom: (task, start) => {
      const span: DaySpan | undefined = plan.row(task)?.span;
      const day = dayOf(start);
      if (!span || day === undefined || day === span.start) return undefined;
      const length = Math.max(work.between(span.start, span.end), 1);
      return dateOfDay(work.endAfter(work.onOrAfter(day), length) - 1);
    },
    workday: (date, side) => {
      const day = dayOf(date);
      if (day === undefined) return date;
      return dateOfDay(side === "start" ? work.onOrAfter(day) : work.onOrBefore(day));
    },
  };
};

export const isLate = (row: PlannedTask<GanttTask>, today: number | undefined) =>
  today !== undefined &&
  row.span !== undefined &&
  row.children.length === 0 &&
  row.span.end <= today &&
  (row.task.progress ?? 0) < 100;

export const waitsOf = (plan: TaskPlan<GanttTask>, { task }: PlannedTask<GanttTask>) =>
  task.waitsFor?.flatMap((id) => {
    const row = plan.row(id);
    return row ? [{ id, label: row.task.label }] : [];
  }) ?? [];

import { keepEqual } from "@culmen/core";
import {
  dayOf,
  firstGanttWindow,
  ganttRange,
  type DaySpan,
  type GanttColumn,
  type GanttPlace,
  type GanttScale,
  type GanttTask,
  type GanttWindow,
  type PlannedTask,
  type TaskBlock,
  type TaskMoveRequest,
  type TaskMoves,
  type TaskPreview,
  type Weekday,
} from "@culmen/core/engines/time";
import type { timePrimitive } from "@culmen/core/engines/time-primitive";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { useMemo, useSyncExternalStore } from "react";
import type { MovingStore } from "../moving.ts";

export type GanttHandle = PrimitiveHandle<typeof timePrimitive>;

export const ganttLayer = "bars";

export const ganttTrack = "all";

export type LoadedEditor = typeof import("./gantt-editor.tsx");

export interface GanttState {
  asked: TaskMoveRequest | null;
  problem: TaskBlock | null;
  saving: { request: TaskMoveRequest; from: readonly GanttTask[] } | null;
  heldSpan: DaySpan | undefined;
  cell: { task: string; column: GanttColumn } | null;
  before: Pick<GanttPlace, "task" | "at"> | null;
  window: GanttWindow;
  opened: { task: string; anchor: HTMLElement } | null;
  editor: LoadedEditor | null;
}

const first: GanttState = {
  asked: null,
  problem: null,
  saving: null,
  heldSpan: undefined,
  cell: null,
  before: null,
  window: firstGanttWindow,
  opened: null,
  editor: null,
};

export interface GanttFrame {
  range: DaySpan;
  span: DaySpan | undefined;
  top: number;
  left: number;
  drawn: string;
  hasFocus: boolean;
  confirm: HTMLElement | null;
}

export const createGanttStore = () => {
  const listeners = new Set<() => void>();
  let state = first;
  let frame: GanttFrame = {
    range: { start: 0, end: 1 },
    span: undefined,
    top: 0,
    left: 0,
    drawn: "",
    hasFocus: false,
    confirm: null,
  };
  return {
    get: () => state,
    set: (change: Partial<GanttState>) => {
      const next = { ...state, ...change };
      next.problem = keepEqual(state.problem, next.problem);
      next.window = keepEqual(state.window, next.window);
      if ((Object.keys(next) as (keyof GanttState)[]).every((key) => next[key] === state[key]))
        return;
      state = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    frame: () => frame,
    remember: (change: Partial<GanttFrame>) => {
      frame = { ...frame, ...change };
    },
  };
};

export type GanttStore = ReturnType<typeof createGanttStore>;

export interface GanttChart {
  store: GanttStore;
  moving: MovingStore;
  subscribe: (listener: () => void) => () => void;
}

export interface GanttPlanView<T extends GanttTask> {
  moves: TaskMoves<T>;
  rows: readonly PlannedTask<T>[];
  shown: ReadonlyMap<string, number>;
  scale: GanttScale;
  weekStartsOn: Weekday;
  today: number | undefined;
}

export const useGanttChart = (store: GanttStore, moving: MovingStore): GanttChart =>
  useMemo(
    () => ({
      store,
      moving,
      subscribe: (listener) => {
        const stop = store.subscribe(listener);
        const stopMoving = moving.subscribe(listener);
        return () => {
          stop();
          stopMoving();
        };
      },
    }),
    [store, moving],
  );

export const useGanttState = <T>(
  { store }: Pick<GanttChart, "store">,
  read: (state: GanttState) => T,
): T =>
  useSyncExternalStore(
    store.subscribe,
    () => read(store.get()),
    () => read(first),
  );

export const movingIn = (chart: GanttChart, tasks: readonly GanttTask[]) => {
  const { moving, from } = chart.moving.get();
  return moving?.dropped && from !== tasks ? null : moving;
};

const previewIn = <T extends GanttTask>(
  chart: GanttChart,
  moves: TaskMoves<T>,
): TaskPreview<T> | undefined => {
  const moving = movingIn(chart, moves.tasks);
  if (moving) return moves.preview(moves.request(moving.id, moving.shift));
  const { asked, saving } = chart.store.get();
  return moves.preview(asked ?? (saving?.from === moves.tasks ? saving.request : undefined));
};

export const usePreview = <T extends GanttTask>(chart: GanttChart, moves: TaskMoves<T>) =>
  useSyncExternalStore(
    chart.subscribe,
    () => previewIn(chart, moves),
    () => undefined,
  );

const movedSpanIn = <T extends GanttTask>(chart: GanttChart, moves: TaskMoves<T>) => {
  const moving = movingIn(chart, moves.tasks);
  return moving?.by === "pointer" && !moving.dropped
    ? chart.store.get().heldSpan
    : previewIn(chart, moves)?.plan.span;
};

const around = (one: DaySpan | undefined, other: DaySpan | undefined): DaySpan | undefined =>
  one && other
    ? { start: Math.min(one.start, other.start), end: Math.max(one.end, other.end) }
    : (one ?? other);

const write = (span: DaySpan | undefined) => (span ? `${span.start} ${span.end}` : "");

const useSpan = (key: string): DaySpan | undefined =>
  useMemo(() => {
    const [start, end] = key.split(" ").map(Number);
    return end === undefined ? undefined : { start: start!, end };
  }, [key]);

export const useMovedSpan = <T extends GanttTask>(chart: GanttChart, moves: TaskMoves<T>) =>
  useSpan(
    useSyncExternalStore(
      chart.subscribe,
      () => write(movedSpanIn(chart, moves)),
      () => "",
    ),
  );

export const useRange = <T extends GanttTask>(
  chart: GanttChart,
  { moves, scale, today, weekStartsOn }: GanttPlanView<T>,
): DaySpan => {
  const read = (moved: DaySpan | undefined) =>
    write(ganttRange(around(moves.plan.span, moved), scale, today ?? 0, weekStartsOn));
  return useSpan(
    useSyncExternalStore(
      chart.subscribe,
      () => read(movedSpanIn(chart, moves)),
      () => read(undefined),
    ),
  )!;
};

const localDate = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const eachMinute = (listener: () => void) => {
  const timer = setInterval(listener, 60_000);
  return () => clearInterval(timer);
};

const never = () => () => {};

const unknown = () => undefined;

export const useToday = (now: string | undefined): number | undefined => {
  const isGiven = now !== undefined;
  const local = useSyncExternalStore(
    isGiven ? never : eachMinute,
    isGiven ? unknown : localDate,
    unknown,
  );
  return dayOf((now ?? local ?? "").slice(0, 10));
};

export const sameProps = <P extends object>(last: P, next: P) =>
  (Object.keys(next) as (keyof P)[]).every((key) =>
    Object.is(keepEqual(last[key], next[key]), last[key]),
  );

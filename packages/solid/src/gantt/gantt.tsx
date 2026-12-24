import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  onCleanup,
  onSettled,
  Show,
  untrack,
  type Component,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { attributeChange, createChange, ganttMessages, type ChangeDetails } from "@culmen/core";
import {
  createWorkDays,
  dateOfDay,
  dayOf,
  freeDays,
  ganttDaySize,
  ganttRange,
  ganttRowSize,
  ganttScales,
  ganttTicks,
  linkPath,
  nextCell,
  planTasks,
  shownTasks,
  type DaySpan,
  type GanttChangeDetails,
  type GanttScale,
  type GanttTask,
  type PlannedTask,
  type TaskMoveRequest,
  type TaskMoveResult,
  type TaskPlan,
  type Weekday,
  type WorkCalendar,
} from "@culmen/core/engines/time";
import {
  announce,
  timePrimitive,
  trackKey,
  type MovingSpan,
  type SpanShift,
} from "@culmen/core/engines/time-primitive";
import { chevronRightIcon } from "@culmen/icons";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createMoving, ignoreHeldPress } from "../moving.ts";
import type { GanttEditorProps } from "./gantt-editor.tsx";

export type { GanttChangeDetails, GanttScale, GanttTask };

export interface GanttProps<T extends GanttTask> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  tasks?: readonly T[];
  defaultTasks?: readonly T[];
  onTasksChange?: (tasks: T[], details: GanttChangeDetails) => void;
  scale?: GanttScale;
  defaultScale?: GanttScale;
  onScaleChange?: (scale: GanttScale, details: ChangeDetails) => void;
  collapsed?: readonly string[];
  defaultCollapsed?: readonly string[];
  onCollapsedChange?: (collapsed: string[], details: ChangeDetails) => void;
  calendar?: WorkCalendar;
  weekStartsOn?: Weekday;
  now?: string;
  editable?: boolean | ((task: T) => boolean);
  critical?: boolean;
  toolbar?: JSX.Element;
  onTaskPress?: (task: T, details: ChangeDetails) => void;
  children?: (task: T, popover: { close: () => void }) => JSX.Element;
}

const columns = ["task", "dates", "waitsFor", "timeline"] as const;

type Column = (typeof columns)[number];

const layer = "bars";
const track = "all";
const overscan = 10;
const still: SpanShift = { across: 0, start: 0, end: 0 };

const unit = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

const sameList = (one: readonly unknown[], other: readonly unknown[]) =>
  one.length === other.length && one.every((entry, index) => entry === other[index]);

const sameSpan = (one: DaySpan | undefined, other: DaySpan | undefined) =>
  one?.start === other?.start && one?.end === other?.end;

const sameRow = (
  one: PlannedTask<GanttTask> | undefined,
  other: PlannedTask<GanttTask> | undefined,
) =>
  one === other ||
  (one !== undefined &&
    other !== undefined &&
    one.task === other.task &&
    one.depth === other.depth &&
    one.children.length === other.children.length &&
    one.milestone === other.milestone &&
    one.slack === other.slack &&
    sameSpan(one.span, other.span) &&
    sameList(one.startsBeforeEndOf, other.startsBeforeEndOf));

const around = (one: DaySpan | undefined, other: DaySpan | undefined): DaySpan | undefined =>
  one && other
    ? { start: Math.min(one.start, other.start), end: Math.max(one.end, other.end) }
    : (one ?? other);

const localDate = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const press = (event: MouseEvent, reason = "press") =>
  createChange(reason, { source: event.detail === 0 ? "keyboard" : "mouse", event });

export function Gantt<T extends GanttTask>(props: GanttProps<T>) {
  const { t, locale } = useMessages(ganttMessages);
  const merged = merge({ weekStartsOn: 1 as Weekday, editable: true, critical: false }, props);
  const rest = omit(
    merged,
    "tasks",
    "defaultTasks",
    "onTasksChange",
    "scale",
    "defaultScale",
    "onScaleChange",
    "collapsed",
    "defaultCollapsed",
    "onCollapsedChange",
    "calendar",
    "weekStartsOn",
    "now",
    "editable",
    "critical",
    "toolbar",
    "onTaskPress",
    "children",
    "class",
    "aria-label",
    "aria-labelledby",
  );
  const id = createUniqueId();
  let root: HTMLDivElement | undefined;
  let viewport: HTMLDivElement | undefined;
  let confirmButton: HTMLElement | undefined;

  const [ownTasks, setOwnTasks] = createSignal<readonly T[]>(
    untrack(() => props.defaultTasks ?? []),
  );
  const [ownScale, setOwnScale] = createSignal<GanttScale>(
    untrack(() => props.defaultScale ?? "week"),
  );
  const [ownCollapsed, setOwnCollapsed] = createSignal<readonly string[]>(
    untrack(() => props.defaultCollapsed ?? []),
  );
  const [clock, setClock] = createSignal<string | undefined>(undefined);
  const tasks = () => props.tasks ?? ownTasks();
  const scale = () => props.scale ?? ownScale();
  const collapsed = createMemo(() => new Set(props.collapsed ?? ownCollapsed()));
  const today = createMemo(() => dayOf((props.now ?? clock() ?? "").slice(0, 10)));

  const work = createMemo(() => createWorkDays(merged.calendar));
  const plan = createMemo(() => planTasks(tasks(), merged.calendar));
  const canMove = (task: T) =>
    typeof merged.editable === "function" ? merged.editable(task) : merged.editable;

  const [pending, setPending] = createSignal<TaskMoveRequest | null>(null);
  const [problem, setProblem] = createSignal<{ task: string; by: readonly string[] } | null>(null);

  const requestOf = (task: string, { start, end }: SpanShift): TaskMoveRequest | undefined => {
    const span = plan().row(task)?.span;
    if (!span) return undefined;
    const { milestone, children } = plan().row(task)!;
    if (milestone || children.length > 0 || (start === 0 && end === 0))
      return { task, start: dateOfDay(span.start + start) };
    return {
      task,
      ...(start !== 0 && { start: dateOfDay(span.start + start) }),
      end: dateOfDay(span.end - 1 + end),
    };
  };
  let lastMove: { plan: TaskPlan<T>; key: string; result: TaskMoveResult<T> | undefined } | null =
    null;
  const moveOf = (request: TaskMoveRequest | undefined) => {
    const current = plan();
    if (!request) return undefined;
    const key = [request.task, request.start, request.end].join(" ");
    if (lastMove?.plan !== current || lastMove.key !== key)
      lastMove = { plan: current, key, result: current.move(request) };
    return lastMove.result;
  };
  const movedPlans = new WeakMap<readonly T[], TaskPlan<T>>();
  const movedPlan = (moved: T[]) => {
    const known = movedPlans.get(moved);
    if (known) return known;
    const next = planTasks(moved, merged.calendar);
    movedPlans.set(moved, next);
    return next;
  };
  const under = (task: string): Set<string> => {
    const all = new Set([task]);
    for (const entry of all) for (const child of plan().row(entry)?.children ?? []) all.add(child);
    return all;
  };
  const othersIn = (request: TaskMoveRequest) => {
    const result = moveOf(request);
    if (result?.status !== "moved") return [];
    const own = under(request.task);
    return result.move.changes.map(({ task }) => task).filter((task) => !own.has(task));
  };

  const names = (ids: readonly string[]) => {
    const labels = ids.map((task) => plan().row(task)?.task.label ?? task);
    return labels.length <= 3
      ? new Intl.ListFormat(locale()).format(labels)
      : t("gantt.others", {
          names: labels.slice(0, 2).join(", "),
          count: labels.length - 2,
        });
  };
  const dates = createMemo(
    () => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", timeZone: "UTC" }),
  );
  const when = (span: DaySpan | undefined) =>
    span
      ? dates().formatRange(span.start * 86_400_000, (span.end - 1) * 86_400_000)
      : t("gantt.noDates");
  const blocked = ({ task, by }: { task: string; by: readonly string[] }) =>
    t("gantt.blocked", { task: plan().row(task)?.task.label ?? task, tasks: names(by) });

  type Answer = "moved" | "same" | "refused" | "blocked" | "asks";
  const apply = (request: TaskMoveRequest, details: ChangeDetails): Answer => {
    const result = moveOf(request);
    if (!result) return "same";
    if (result.status === "blocked") return "blocked";
    const attributed = Object.defineProperty(attributeChange(details), "move", {
      value: result.move,
      enumerable: true,
    }) as GanttChangeDetails;
    props.onTasksChange?.(result.tasks, attributed);
    if (details.canceled) return "refused";
    setOwnTasks(result.tasks);
    return "moved";
  };
  const change = (request: TaskMoveRequest, details: ChangeDetails): Answer => {
    if (othersIn(request).length === 0) return apply(request, details);
    setPending(request);
    return "asks";
  };

  const [saving, setSaving] = createSignal<{
    request: TaskMoveRequest;
    from: readonly T[];
  } | null>(null);
  const gantt = usePrimitive(timePrimitive, () => ({
    layers: {
      [layer]: {
        axis: "x" as const,
        tracks: [track],
        get length() {
          return range().end - range().start;
        },
        step: 1,
      },
    },
    settled: tasks(),
    layerOf: (task: string): string | undefined => (plan().row(task)?.span ? layer : undefined),
    fit: (task: string, shift: SpanShift, from: SpanShift, by: MovingSpan["by"]) => {
      const row = plan().row(task);
      if (!row?.span || !canMove(row.task) || saving()?.from === tasks()) return undefined;
      if (shift.start === 0 && shift.end === 0) {
        setProblem(null);
        return still;
      }
      const resizes = by === "key" ? shift.start === from.start : shift.start !== shift.end;
      if (resizes && (row.milestone || row.children.length > 0)) return undefined;
      const outcome = (at: SpanShift) => {
        const result = moveOf(requestOf(task, at));
        return result?.status === "moved" ? JSON.stringify(result.move.changes) : "";
      };
      const step = Math.sign(shift.start - from.start || shift.end - from.end);
      const before = by === "key" ? outcome(from) : undefined;
      const { span } = row;
      const kept = by === "key" ? from : still;
      const length = Math.max(work().between(span.start + kept.start, span.end + kept.end), 1);
      const place = (at: SpanShift): SpanShift => {
        if (resizes || row.milestone || row.children.length > 0) return { ...at, across: 0 };
        const wanted = span.start + at.start;
        const start =
          by === "key" && step < 0 ? work().onOrBefore(wanted) : work().onOrAfter(wanted);
        return {
          across: 0,
          start: start - span.start,
          end: work().endAfter(start, length) - span.end,
        };
      };
      let next = place(shift);
      for (let tries = 0; tries < 31; tries += 1) {
        if (span.start + next.start >= span.end + next.end) return undefined;
        const result = moveOf(requestOf(task, next));
        if (result?.status === "blocked") {
          const reason = { task, by: result.by };
          setProblem(reason);
          if (by === "key") announce(blocked(reason), { priority: "assertive" });
          return undefined;
        }
        if (before === undefined || outcome(next) !== before) break;
        next = place({
          across: 0,
          start: next.start + (resizes ? 0 : step),
          end: next.end + step,
        });
      }
      setProblem(null);
      return next;
    },
    shift: (task: string, shift: SpanShift, details: ChangeDetails) => {
      const request = requestOf(task, shift);
      const answer = request ? change(request, details) : "same";
      return answer === "asks" ? ("asks" as const) : answer === "moved";
    },
    message: (type: "grab" | "move" | "drop" | "cancel", task: string, shift: SpanShift) => {
      const request = requestOf(task, shift);
      const result = moveOf(request);
      const next = result?.status === "moved" ? movedPlan(result.tasks) : plan();
      const text = t(`gantt.${type}`, {
        task: plan().row(task)?.task.label ?? task,
        when: when(next.row(task)?.span),
      });
      const others = type === "move" && request ? othersIn(request) : [];
      return others.length > 0 ? `${text} ${t("gantt.alsoMoves", { tasks: names(others) })}` : text;
    },
  }));
  const { slot: useSlot, api } = gantt;

  const { held, moving } = createMoving(gantt.instance, tasks);
  onCleanup(
    gantt.instance.subscribe(() => {
      const { moving: current } = gantt.instance.get();
      if (current === null) setProblem(null);
      else if (!current.dropped) setPending(null);
    }),
  );
  const previewed = createMemo((): TaskMoveRequest | undefined => {
    const current = moving();
    if (current) return requestOf(current.id, current.shift);
    const saved = saving();
    return pending() ?? (saved?.from === tasks() ? saved.request : undefined);
  });
  const preview = createMemo(() => {
    const request = previewed();
    const result = moveOf(request);
    if (!request || result?.status !== "moved") return undefined;
    const next = movedPlan(result.tasks);
    const changed = new Set<string>();
    for (const { task } of result.move.changes) {
      let at: string | undefined = task;
      while (at !== undefined && !changed.has(at)) {
        changed.add(at);
        at = plan().row(at)?.task.parent;
      }
    }
    return {
      task: request.task,
      others: othersIn(request),
      moves: result.move.changes.map(({ task }) => task),
      changed,
      plan: next,
    };
  });
  const stretch = createMemo(
    (before: DaySpan | undefined) => {
      const current = moving();
      return current?.by === "pointer" && !current.dropped ? before : preview()?.plan.span;
    },
    { equals: sameSpan },
  );
  const range = createMemo(
    () => ganttRange(around(plan().span, stretch()), scale(), today() ?? 0, merged.weekStartsOn),
    { equals: sameSpan },
  );
  createEffect(saving, (saved) => {
    if (!saved) return;
    const timer = setTimeout(() => setSaving(null), 1000);
    return () => clearTimeout(timer);
  });
  createEffect(
    () => saving()?.from !== undefined && saving()?.from !== tasks(),
    (saved) => {
      if (saved) setSaving(null);
    },
  );
  const shownPlan = createMemo(() => preview()?.plan ?? plan());

  const rows = createMemo(() => shownTasks(plan().rows, collapsed()));
  const rowIds = createMemo(() => rows().map(({ task }) => task.id), { equals: sameList });
  const indexOf = createMemo(() => new Map(rowIds().map((task, index) => [task, index])));

  const [activeCell, setActiveCell] = createSignal<{ task: string; column: Column } | null>(null);
  const active = createMemo(
    (before: { task: string; column: Column; at: number } | undefined) => {
      const current = activeCell();
      const column = current?.column ?? "task";
      let task = current?.task;
      while (task !== undefined && !indexOf().has(task)) task = plan().row(task)?.task.parent;
      task ??=
        before && indexOf().has(before.task)
          ? before.task
          : rowIds()[Math.min(before?.at ?? 0, rowIds().length - 1)];
      return task === undefined ? undefined : { task, column, at: indexOf().get(task)! };
    },
    {
      equals: (one, other) =>
        one?.task === other?.task && one?.column === other?.column && one?.at === other?.at,
    },
  );

  const [firstRow, setFirstRow] = createSignal(0);
  const [rowCount, setRowCount] = createSignal(30);
  const [days, setDays] = createSignal<DaySpan>({ start: 0, end: 90 }, { equals: sameSpan });
  let seen = { top: 0, left: 0 };
  const look = () => {
    if (!viewport || viewport.clientWidth === 0) return;
    const row = ganttRowSize * unit();
    const day = ganttDaySize[untrack(scale)] * unit();
    const { scrollTop, scrollLeft, clientHeight, clientWidth } = viewport;
    seen = { top: scrollTop, left: scrollLeft };
    const part = Math.ceil(clientWidth / day / 56) * 28;
    const from = Math.floor(Math.abs(scrollLeft) / day / part) * part;
    setFirstRow(Math.max(Math.floor(scrollTop / row / overscan) * overscan - overscan, 0));
    setRowCount((Math.ceil(clientHeight / row / overscan) + 3) * overscan);
    setDays({ start: from - part, end: from + part * 4 });
  };
  const windowIds = createMemo(
    () => {
      const shown = rowIds().slice(firstRow(), firstRow() + rowCount());
      const current = active();
      if (!current || shown.includes(current.task)) return shown;
      return current.at < firstRow() ? [current.task, ...shown] : [...shown, current.task];
    },
    { equals: sameList },
  );
  createEffect(windowIds, () => {
    if (viewport?.contains(document.activeElement)) viewport.scrollTo(seen);
  });
  const within = createMemo(
    () => ({
      start: Math.min(Math.max(range().start + days().start, range().start), range().end),
      end: Math.min(range().start + days().end, range().end),
    }),
    { equals: sameSpan },
  );
  const ticks = createMemo(() =>
    ganttTicks(within(), scale(), { locale: locale(), weekStartsOn: merged.weekStartsOn }),
  );
  const free = createMemo(() => (scale() === "month" ? [] : freeDays(within(), work().works)));

  const visibleOf = (task: string) => {
    let at: string | undefined = task;
    while (at !== undefined && !indexOf().has(at)) at = plan().row(at)?.task.parent;
    return at;
  };
  const links = createMemo(() => {
    const found = new Map<string, { d: string; early: boolean }>();
    const first = firstRow();
    const last = first + rowCount();
    for (const { task } of plan().rows) {
      if (!task.waitsFor?.length) continue;
      const to = visibleOf(task.id);
      for (const from of task.waitsFor) {
        const start = plan().row(from) && visibleOf(from);
        if (to === undefined || start === undefined || start === to) continue;
        const [one, two] = [indexOf().get(start)!, indexOf().get(to)!];
        if (Math.max(one, two) < first || Math.min(one, two) > last) continue;
        const [before, after] = [shownPlan().row(start), shownPlan().row(to)];
        if (!before?.span || !after?.span) continue;
        found.set(`${start} ${to}`, {
          early: shownPlan().row(task.id)!.startsBeforeEndOf.includes(from),
          d: linkPath(
            { row: one, span: before.span, milestone: before.milestone },
            { row: two, span: after.span, milestone: after.milestone },
            scale(),
            range().start,
          ),
        });
      }
    }
    return found;
  });
  const linkIds = createMemo(() => [...links().keys()], { equals: sameList });

  const cell = (task: string, column: Column) =>
    [...(root?.querySelectorAll<HTMLElement>(".culmen-gantt__row") ?? [])]
      .find((row) => row.dataset["task"] === task)
      ?.querySelector<HTMLElement>(`[data-column="${column}"]`) ?? undefined;
  const focusCell = (task: string, column: Column) => {
    setActiveCell({ task, column });
    queueMicrotask(() => {
      const target = cell(task, column);
      target?.focus({ preventScroll: true });
      reveal(target, column);
    });
  };
  const reveal = (target: HTMLElement | undefined, column: Column) => {
    const bar = column === "timeline" && target?.querySelector(".culmen-gantt__bar");
    (bar || target)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  let focusWithin = false;
  createEffect(
    () => active(),
    (current) => {
      if (!focusWithin || !current) return;
      queueMicrotask(() => {
        if (document.activeElement === document.body) cell(current.task, current.column)?.focus();
      });
    },
  );

  const toggle = (task: string, details: ChangeDetails) => {
    const next = new Set(collapsed());
    if (!next.delete(task)) next.add(task);
    props.onCollapsedChange?.([...next], details);
    if (!details.canceled) setOwnCollapsed([...next]);
  };
  const setScale = (next: GanttScale, details: ChangeDetails) => {
    props.onScaleChange?.(next, details);
    if (!details.canceled) setOwnScale(next);
  };

  const visits: string[] = [];
  const goTo = (task: string, from: string) => {
    const target = visibleOf(task);
    if (target === undefined) return;
    visits.push(from);
    focusCell(target, "task");
  };

  let visiting: string | undefined;
  const endFrom = ({ span }: PlannedTask<T>, from: string) => {
    const day = dayOf(from);
    if (!span || day === undefined || day === span.start) return undefined;
    const length = Math.max(work().between(span.start, span.end), 1);
    return dateOfDay(work().endAfter(work().onOrAfter(day), length) - 1);
  };

  const workday = (date: string, side: "start" | "end") => {
    const day = dayOf(date);
    if (day === undefined) return date;
    return dateOfDay(side === "start" ? work().onOrAfter(day) : work().onOrBefore(day));
  };

  const [opened, setOpened] = createSignal<string | null>(null);
  const [anchor, setAnchor] = createSignal<HTMLElement | undefined>(undefined);
  const [Editor, setEditor] = createSignal<Component<GanttEditorProps> | null>(null);
  const open = (task: string, from: HTMLElement, details: ChangeDetails) => {
    props.onTaskPress?.(plan().row(task)!.task, details);
    if (details.canceled) return;
    setAnchor(from);
    setOpened(task);
    if (untrack(Editor)) return;
    void import("./gantt-editor.tsx").then(
      ({ GanttEditor }) => setEditor(() => GanttEditor),
      (error: unknown) => {
        setOpened(null);
        throw error;
      },
    );
  };

  let typed = { text: "", at: 0 };
  const find = (key: string, from: string) => {
    typed = {
      text: performance.now() - typed.at < 700 ? typed.text + key : key,
      at: performance.now(),
    };
    const all = rows();
    const at = indexOf().get(from) ?? 0;
    const offset = typed.text.length === 1 ? 1 : 0;
    for (let step = offset; step < all.length + offset; step += 1) {
      const { task } = all[(at + step) % all.length]!;
      if (task.label.toLocaleLowerCase().startsWith(typed.text.toLocaleLowerCase())) return task.id;
    }
    return undefined;
  };

  const keydown = (event: KeyboardEvent, task: string, column: Column) => {
    const target = event.currentTarget as HTMLElement;
    if (event.target !== target) return;
    if (event.repeat && (event.key === " " || event.key === "Enter")) return event.preventDefault();
    if (column === "timeline" && api.keydown(event, task, target)) return;
    if (event.altKey || (event.metaKey && event.key !== "Home" && event.key !== "End")) return;
    const done = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    const row = plan().row(task)!;
    const parent = row.children.length > 0;
    const rtl = getComputedStyle(target).direction === "rtl";
    const key =
      rtl && event.key === "ArrowLeft"
        ? "ArrowRight"
        : rtl && event.key === "ArrowRight"
          ? "ArrowLeft"
          : event.key;
    if (key === "Enter") {
      done();
      const waits = waitsOf(row);
      if (column === "waitsFor" && waits.length === 1) return goTo(waits[0]!, task);
      return open(task, target, createChange("press", { source: "keyboard", event }));
    }
    if (key === " ") {
      done();
      if (column === "timeline") api.hold(task);
      else if (parent) toggle(task, createChange("toggle-key", { source: "keyboard", event }));
      return;
    }
    if (key === "Backspace") {
      const back = visits.pop();
      if (back !== undefined && indexOf().has(back)) {
        done();
        focusCell(back, "waitsFor");
      }
      return;
    }
    if (column === "task" && parent) {
      const isClosed = collapsed().has(task);
      if ((key === "ArrowRight" && isClosed) || (key === "ArrowLeft" && !isClosed)) {
        done();
        return toggle(task, createChange("toggle-key", { source: "keyboard", event }));
      }
    }
    if (column === "task" && key === "ArrowLeft" && row.task.parent !== undefined) {
      done();
      const above = visibleOf(row.task.parent);
      return above === undefined ? undefined : focusCell(above, "task");
    }
    const shown = columns.filter((entry) => (cell(task, entry)?.offsetWidth ?? 0) > 0);
    const next = nextCell({ row: indexOf().get(task)!, column: shown.indexOf(column) }, key, {
      rows: rowIds().length,
      columns: shown.length,
      page: Math.max(Math.floor((viewport?.clientHeight ?? 0) / (ganttRowSize * unit())) - 2, 1),
      jump: event.ctrlKey || event.metaKey,
    });
    if (next) {
      done();
      return focusCell(rowIds()[next.row]!, shown[next.column]!);
    }
    if (event.key.length === 1 && !event.ctrlKey) {
      const match = find(event.key, task);
      if (match === undefined) return;
      done();
      focusCell(match, column);
    }
  };

  const announceBack = ({ task, span }: PlannedTask<T>) =>
    announce(t("gantt.cancel", { task: task.label, when: when(span) }), { priority: "assertive" });
  const answer = (confirmed: boolean, event: MouseEvent | KeyboardEvent) => {
    const request = pending();
    setPending(null);
    if (!request) return;
    const next = preview()?.plan.row(request.task)?.span;
    const from = tasks();
    const moved =
      confirmed &&
      apply(
        request,
        createChange("confirm-press", {
          source: event instanceof MouseEvent && event.detail > 0 ? "mouse" : "keyboard",
          event,
        }),
      ) === "moved";
    if (moved && props.tasks) setSaving({ request, from });
    const row = plan().row(request.task);
    if (!row) return;
    if (moved)
      announce(t("gantt.drop", { task: row.task.label, when: when(next) }), {
        priority: "assertive",
      });
    else announceBack(row);
    const target = visibleOf(request.task);
    if (target !== undefined) focusCell(target, "timeline");
  };

  let answering = false;
  createEffect(
    () => pending() !== null && !preview()?.others.length,
    (stale) =>
      untrack(() => {
        if (!stale) return;
        const task = pending()!.task;
        setPending(null);
        const row = plan().row(task);
        if (row) announceBack(row);
        if (!answering) return;
        const target = visibleOf(task);
        if (target !== undefined) focusCell(target, "timeline");
        else if (active()) focusCell(active()!.task, active()!.column);
      }),
  );

  const showToday = () => {
    const at = today();
    if (at === undefined || !viewport) return;
    const day = ganttDaySize[scale()] * unit();
    const across = Math.max((at - range().start) * day - viewport.clientWidth / 4, 0);
    viewport.scrollTo({
      left: getComputedStyle(viewport).direction === "rtl" ? -across : across,
    });
  };
  createEffect(
    () => ({ start: range().start, size: ganttDaySize[scale()] }),
    ({ start, size }, before) => {
      if (before && viewport && before.size === size) {
        const by = (before.start - start) * size * unit();
        viewport.scrollLeft += getComputedStyle(viewport).direction === "rtl" ? -by : by;
      }
      look();
    },
  );
  createEffect(
    () => held(),
    (current) => {
      if (current?.by === "key" && !current.dropped)
        api.element(current.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
  );
  onSettled(() => {
    look();
    const watcher = new ResizeObserver(look);
    if (viewport) watcher.observe(viewport);
    if (props.now !== undefined) return () => watcher.disconnect();
    setClock(localDate());
    const timer = setInterval(() => setClock(localDate()), 60_000);
    return () => {
      clearInterval(timer);
      watcher.disconnect();
    };
  });

  const Bar = (bar: { task: string; row: PlannedTask<T> }) => {
    const slot = useSlot("bar", () => ({ value: bar.task }));
    const movable = () => canMove(bar.row.task);
    const resizable = () => movable() && !bar.row.milestone && bar.row.children.length === 0;
    return (
      <div
        {...slot}
        class="culmen-gantt__bar"
        style={{
          "--start": bar.row.span!.start - range().start,
          "--size": bar.row.span!.end - bar.row.span!.start,
        }}
        data-kind={bar.row.milestone ? "milestone" : bar.row.children.length > 0 ? "group" : "task"}
        data-tone={bar.row.startsBeforeEndOf.length > 0 || late(bar.row) ? "danger" : undefined}
        data-critical={merged.critical && bar.row.critical ? "" : undefined}
        data-changed={preview()?.changed.has(bar.task) ? "" : undefined}
        onClick={(event) => {
          const target = cell(bar.task, "timeline");
          setActiveCell({ task: bar.task, column: "timeline" });
          if (target) open(bar.task, target, press(event));
        }}
      >
        <Show when={bar.row.task.progress}>
          {(done) => <span class="culmen-gantt__progress" style={{ "--progress": done() / 100 }} />}
        </Show>
        <Show when={resizable()}>
          <span class="culmen-gantt__edge" data-span-edge="start" />
          <span class="culmen-gantt__edge" data-span-edge="end" />
        </Show>
      </div>
    );
  };

  const late = (row: PlannedTask<T>) => {
    const at = today();
    return (
      at !== undefined &&
      row.span !== undefined &&
      row.children.length === 0 &&
      row.span.end <= at &&
      (row.task.progress ?? 0) < 100
    );
  };
  const note = (row: PlannedTask<T>) => {
    if (!row.span) return t("gantt.noDates");
    const done = row.task.progress;
    const slack = row.slack ?? 0;
    return [
      row.startsBeforeEndOf.length > 0 && t("gantt.early", { tasks: names(row.startsBeforeEndOf) }),
      late(row) && t("gantt.late"),
      done !== undefined &&
        t("gantt.done", {
          percent: new Intl.NumberFormat(locale(), { style: "percent" }).format(done / 100),
        }),
      slack > 0 ? t("gantt.spare", { count: slack }) : t("gantt.critical"),
    ]
      .filter(Boolean)
      .join(", ");
  };

  const waitsOf = (row: PlannedTask<T>) =>
    row.task.waitsFor?.filter((entry) => plan().row(entry)) ?? [];
  const brief = (row: PlannedTask<T>) => {
    const waits = waitsOf(row);
    return `${[when(row.span), waits.length > 0 && t("gantt.after", { tasks: names(waits) })]
      .filter(Boolean)
      .join(", ")}, `;
  };

  const Row = (item: { id: string }) => {
    const row = createMemo(() => shownPlan().row(item.id), { equals: sameRow });
    const ghost = createMemo(
      () => {
        const span = plan().row(item.id)?.span;
        return preview()?.changed.has(item.id) && !sameSpan(span, row()?.span) ? span : undefined;
      },
      { equals: sameSpan },
    );
    const activeColumn = createMemo(() =>
      active()?.task === item.id ? active()!.column : undefined,
    );
    const closed = createMemo(() => collapsed().has(item.id));
    const waits = createMemo(
      () => row()?.task.waitsFor?.filter((entry) => plan().row(entry)) ?? [],
      { equals: sameList },
    );
    const cellProps = (column: Column) => ({
      class: "culmen-gantt__cell",
      "data-column": column,
      get tabindex() {
        return activeColumn() === column ? 0 : -1;
      },
      onKeyDown: (event: KeyboardEvent) => keydown(event, item.id, column),
      onFocus: () => setActiveCell({ task: item.id, column }),
    });
    return (
      <Show when={row()}>
        {(shown) => (
          <div
            class="culmen-gantt__row"
            role="row"
            data-task={item.id}
            aria-level={shown().depth + 1}
            aria-expanded={shown().children.length > 0 ? (closed() ? "false" : "true") : undefined}
            aria-rowindex={(indexOf().get(item.id) ?? 0) + 2}
            data-changed={preview()?.changed.has(item.id) ? "" : undefined}
            style={{ "--row": indexOf().get(item.id), "--depth": shown().depth }}
          >
            <div {...cellProps("task")} role="rowheader">
              <Show when={shown().children.length > 0}>
                <span
                  class="culmen-gantt__toggle"
                  aria-hidden="true"
                  onClick={(event) => toggle(item.id, press(event, "toggle-press"))}
                >
                  <Icon icon={chevronRightIcon} size="sm" decorative />
                </span>
              </Show>
              <span
                class="culmen-gantt__name"
                onClick={(event) =>
                  open(
                    item.id,
                    event.currentTarget.closest<HTMLElement>("[role=rowheader]")!,
                    press(event),
                  )
                }
              >
                {shown().task.label}
              </span>
            </div>
            <div {...cellProps("dates")} role="gridcell">
              {when(shown().span)}
            </div>
            <div {...cellProps("waitsFor")} role="gridcell">
              <For each={waits()}>
                {(entry, index) => (
                  <>
                    {index() > 0 ? ", " : ""}
                    <span class="culmen-gantt__link" onClick={() => goTo(entry, item.id)}>
                      {plan().row(entry)?.task.label}
                    </span>
                  </>
                )}
              </For>
            </div>
            <div {...cellProps("timeline")} role="gridcell" onFocusOut={() => api.release()}>
              <span class="culmen-gantt__brief">{brief(shown())}</span>
              <span class="culmen-gantt__note">
                {[
                  ghost()
                    ? t("gantt.was", { when: when(ghost()) })
                    : preview()?.changed.has(item.id) && t("gantt.inside"),
                  note(shown()),
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              <Show when={ghost()}>
                {(span) => (
                  <span
                    class="culmen-gantt__ghost"
                    aria-hidden="true"
                    style={{
                      "--start": span().start - range().start,
                      "--size": span().end - span().start,
                    }}
                  />
                )}
              </Show>
              <Show when={shown().span}>
                <Bar task={item.id} row={shown()} />
              </Show>
            </div>
          </div>
        )}
      </Show>
    );
  };

  const taskDetails = (task: () => T, close: () => void) => {
    const current = merge(task) as T;
    return props.children?.(current, { close });
  };

  const All = () => {
    const [shown, setShown] = createSignal(false);
    return (
      <details class="culmen-gantt__all" onToggle={(event) => setShown(event.currentTarget.open)}>
        <summary>{t("gantt.all", { count: preview()?.moves.length ?? 0 })}</summary>
        <Show when={shown()}>
          <ul class="culmen-gantt__list" tabindex="0">
            <For each={preview()?.moves ?? []}>
              {(task) => (
                <li>
                  {plan().row(task)?.task.label}, {when(preview()?.plan.row(task)?.span)}
                </li>
              )}
            </For>
          </ul>
        </Show>
      </details>
    );
  };

  const chart = useSlot("track", () => ({ value: trackKey(layer, track) }));
  const status = () => {
    const reason = problem();
    if (reason) return blocked(reason);
    const current = preview();
    if (!current || current.others.length === 0 || (saving() && !pending() && !moving()))
      return undefined;
    return pending()
      ? t("gantt.question", {
          task: plan().row(current.task)!.task.label,
          when: when(current.plan.row(current.task)?.span),
          tasks: names(current.others),
        })
      : t("gantt.alsoMoves", { tasks: names(current.others) });
  };

  return (
    <div
      {...rest}
      ref={[
        (element: HTMLDivElement) => {
          root = element;
        },
        props.ref,
      ]}
      class={["culmen-gantt", merged.class]}
      data-scale={scale()}
    >
      <span class="culmen-gantt__hint" id={`${id}-hint`}>
        {t("gantt.hint")}
      </span>
      <div class="culmen-gantt__toolbar">
        <Button variant="outline" size="sm" onClick={showToday}>
          {t("gantt.today")}
        </Button>
        <ToggleGroup
          aria-label={t("gantt.scale")}
          value={[scale()]}
          onValueChange={(value, details) => {
            const next = value.find((entry) => entry !== scale());
            if (next) setScale(next as GanttScale, details);
            else details.cancel();
          }}
        >
          <For each={ganttScales}>
            {(entry) => (
              <Toggle value={entry} variant="outline" size="sm">
                {t(`gantt.${entry}`)}
              </Toggle>
            )}
          </For>
        </ToggleGroup>
        {props.toolbar}
      </div>
      <div
        class="culmen-gantt__viewport"
        ref={(element) => {
          viewport = element;
        }}
        onScroll={look}
        onFocusIn={() => {
          focusWithin = true;
        }}
        onFocusOut={({ target }) =>
          queueMicrotask(() => {
            if (
              target instanceof Element &&
              target.isConnected &&
              !viewport?.contains(document.activeElement)
            )
              focusWithin = false;
          })
        }
      >
        <div
          class="culmen-gantt__grid"
          role="treegrid"
          aria-label={merged["aria-label"]}
          aria-labelledby={merged["aria-labelledby"]}
          aria-describedby={`${id}-hint`}
          aria-rowcount={rowIds().length + 1}
          style={{
            "--culmen-gantt-days": range().end - range().start,
            "--culmen-gantt-rows": rowIds().length,
          }}
        >
          <div class="culmen-gantt__head" role="rowgroup">
            <div class="culmen-gantt__headings" role="row" aria-rowindex="1">
              <For each={columns}>
                {(column) => (
                  <div class="culmen-gantt__heading" role="columnheader" data-column={column}>
                    <span class={column === "timeline" ? "culmen-gantt__note" : undefined}>
                      {t(`gantt.${column}`)}
                    </span>
                    <Show when={column === "timeline"}>
                      <span class="culmen-gantt__ticks" aria-hidden="true">
                        <For each={ticks().major} keyed={(tick) => tick.key}>
                          {(tick) => (
                            <span
                              class="culmen-gantt__tick"
                              data-major=""
                              style={{
                                "--start": Math.max(tick().start - range().start, 0),
                                "--size": tick().end - Math.max(tick().start, range().start),
                              }}
                            >
                              <span class="culmen-gantt__period">{tick().label}</span>
                            </span>
                          )}
                        </For>
                        <For each={ticks().minor} keyed={(tick) => tick.key}>
                          {(tick) => (
                            <span
                              class="culmen-gantt__tick"
                              style={{
                                "--start": tick().start - range().start,
                                "--size": tick().end - tick().start,
                              }}
                            >
                              {tick().label}
                            </span>
                          )}
                        </For>
                      </span>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </div>
          <div {...chart} class="culmen-gantt__chart" aria-hidden="true">
            <For each={free()} keyed={(span) => span.start}>
              {(span) => (
                <span
                  class="culmen-gantt__free"
                  style={{
                    "--start": span().start - range().start,
                    "--size": span().end - span().start,
                  }}
                />
              )}
            </For>
            <svg
              class="culmen-gantt__links"
              viewBox={`0 0 ${(range().end - range().start) * ganttDaySize[scale()] * 16} ${rowIds().length * ganttRowSize * 16}`}
            >
              <For each={linkIds()}>
                {(link) => (
                  <path
                    class="culmen-gantt__path"
                    d={links().get(link)?.d}
                    data-tone={links().get(link)?.early ? "danger" : undefined}
                  />
                )}
              </For>
            </svg>
            <Show
              when={today() !== undefined && today()! >= range().start && today()! < range().end}
            >
              <span class="culmen-gantt__now" style={{ "--start": today()! - range().start }} />
            </Show>
          </div>
          <div class="culmen-gantt__body" role="rowgroup">
            <For each={windowIds()}>{(task) => <Row id={task} />}</For>
          </div>
        </div>
      </div>
      <Show when={status()}>
        {(text) => (
          <div
            class="culmen-gantt__status"
            role="group"
            aria-label={text()}
            data-tone={problem() ? "danger" : undefined}
            onFocusIn={() => {
              answering = true;
            }}
            onFocusOut={({ target }) =>
              queueMicrotask(() => {
                if (target instanceof Element && target.isConnected) answering = false;
              })
            }
            onKeyDown={(event) => {
              ignoreHeldPress(event);
              if (event.key !== "Escape" || !pending()) return;
              event.stopPropagation();
              answer(false, event);
            }}
          >
            <span class="culmen-gantt__message">{text()}</span>
            <Show when={pending()}>
              <Button
                size="sm"
                ref={(element: HTMLButtonElement) => {
                  confirmButton = element;
                  queueMicrotask(() => element.focus());
                }}
                onClick={(event) => answer(true, event)}
              >
                {t("gantt.confirm", { count: preview()?.moves.length ?? 0 })}
              </Button>
              <Button size="sm" variant="ghost" onClick={(event) => answer(false, event)}>
                {t("gantt.keep")}
              </Button>
              <Show when={(preview()?.others.length ?? 0) > 3}>
                <All />
              </Show>
            </Show>
          </div>
        )}
      </Show>
      <Show when={Editor()}>
        {(Loaded) => (
          <Show when={opened()} keyed>
            {(openedTask) => (
              <Show when={plan().row(openedTask)}>
                {(row) => (
                  <Dynamic
                    component={Loaded()}
                    row={row()}
                    when={when(row().span)}
                    note={note(row())}
                    waits={waitsOf(row()).map((entry) => ({
                      id: entry,
                      label: plan().row(entry)!.task.label,
                    }))}
                    onVisit={(task) => {
                      visits.push(row().task.id);
                      visiting = visibleOf(task);
                      if (visiting !== undefined) setActiveCell({ task: visiting, column: "task" });
                    }}
                    endFrom={(from) => endFrom(row(), from)}
                    workday={workday}
                    anchor={anchor()!}
                    returnTo={() => {
                      const visited = visiting !== undefined && cell(visiting, "task");
                      visiting = undefined;
                      if (visited) return visited;
                      if (confirmButton?.isConnected) return confirmButton;
                      return anchor()?.isConnected ? anchor() : undefined;
                    }}
                    editable={canMove(row().task)}
                    onMove={(request: TaskMoveRequest, event: Event) => {
                      const result = change(
                        request,
                        createChange("submit", { source: "keyboard", event }),
                      );
                      const reason = moveOf(request);
                      return result === "blocked" && reason?.status === "blocked"
                        ? blocked({ task: request.task, by: reason.by })
                        : result === "refused"
                          ? t("gantt.refused")
                          : undefined;
                    }}
                    onClose={() => {
                      if (opened() === openedTask) setOpened(null);
                    }}
                  >
                    {(close: () => void) => taskDetails(() => row().task, close)}
                  </Dynamic>
                )}
              </Show>
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}

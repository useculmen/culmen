import type { DaySpan } from "./days.ts";
import { ganttDaySize, ganttRowSize, linkPath, nextCell, type GanttScale } from "./gantt.ts";
import type { PlannedTask, TaskPlan } from "./task-plan.ts";
import type { GanttTask } from "./tasks.ts";

export const ganttColumns = ["task", "dates", "waitsFor", "timeline"] as const;

export type GanttColumn = (typeof ganttColumns)[number];

export interface GanttWindow {
  firstRow: number;
  rowCount: number;
  days: DaySpan;
}

export const firstGanttWindow: GanttWindow = {
  firstRow: 0,
  rowCount: 30,
  days: { start: 0, end: 90 },
};

const overscan = 10;

const rem = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

export const ganttWindow = (
  viewport: HTMLElement | null | undefined,
  scale: GanttScale,
): GanttWindow | undefined => {
  if (!viewport || viewport.clientWidth === 0) return undefined;
  const row = ganttRowSize * rem();
  const day = ganttDaySize[scale] * rem();
  const { scrollTop, scrollLeft, clientHeight, clientWidth } = viewport;
  const part = Math.ceil(clientWidth / day / 56) * 28;
  const from = Math.floor(Math.abs(scrollLeft) / day / part) * part;
  return {
    firstRow: Math.max(Math.floor(scrollTop / row / overscan) * overscan - overscan, 0),
    rowCount: (Math.ceil(clientHeight / row / overscan) + 3) * overscan,
    days: { start: from - part, end: from + part * 4 },
  };
};

export const daysInWindow = (range: DaySpan, days: DaySpan): DaySpan => ({
  start: Math.min(Math.max(range.start + days.start, range.start), range.end),
  end: Math.min(range.start + days.end, range.end),
});

export const scrollByDays = (viewport: HTMLElement, days: number, scale: GanttScale) => {
  const by = days * ganttDaySize[scale] * rem();
  viewport.scrollLeft += isRtl(viewport) ? -by : by;
};

export const scrollToDay = (viewport: HTMLElement, days: number, scale: GanttScale) => {
  const across = Math.max(days * ganttDaySize[scale] * rem() - viewport.clientWidth / 4, 0);
  viewport.scrollTo({ left: isRtl(viewport) ? -across : across });
};

export const ganttCell = (
  root: HTMLElement | null | undefined,
  task: string,
  column: GanttColumn,
): HTMLElement | undefined =>
  [...(root?.querySelectorAll<HTMLElement>(".culmen-gantt__row") ?? [])]
    .find((row) => row.dataset["task"] === task)
    ?.querySelector<HTMLElement>(`[data-column="${column}"]`) ?? undefined;

export const focusGanttCell = (
  root: HTMLElement | null | undefined,
  task: string,
  column: GanttColumn,
) => {
  const target = ganttCell(root, task, column);
  target?.focus({ preventScroll: true });
  const bar = column === "timeline" && target?.querySelector(".culmen-gantt__bar");
  (bar || target)?.scrollIntoView({ block: "nearest", inline: "nearest" });
};

export const visibleTask = (
  plan: TaskPlan<GanttTask>,
  shown: ReadonlyMap<string, number>,
  task: string | undefined,
) => {
  let at = task;
  while (at !== undefined && !shown.has(at)) at = plan.row(at)?.task.parent;
  return at;
};

export interface GanttPlace {
  task: string;
  column: GanttColumn;
  at: number;
}

export const activeGanttCell = (
  plan: TaskPlan<GanttTask>,
  shown: ReadonlyMap<string, number>,
  wanted: { task: string; column: GanttColumn } | null,
  before: Pick<GanttPlace, "task" | "at"> | null | undefined,
): GanttPlace | undefined => {
  const task =
    visibleTask(plan, shown, wanted?.task) ??
    (before && shown.has(before.task)
      ? before.task
      : [...shown.keys()][Math.min(before?.at ?? 0, shown.size - 1)]);
  return task === undefined
    ? undefined
    : { task, column: wanted?.column ?? "task", at: shown.get(task)! };
};

export const rowsInWindow = (
  ids: readonly string[],
  { firstRow, rowCount }: Pick<GanttWindow, "firstRow" | "rowCount">,
  active: GanttPlace | undefined,
): string[] => {
  const shown = ids.slice(firstRow, firstRow + rowCount);
  if (!active || shown.includes(active.task)) return shown;
  return active.at < firstRow ? [active.task, ...shown] : [...shown, active.task];
};

export interface GanttLink {
  d: string;
  early: boolean;
}

export const ganttLinks = (
  plan: TaskPlan<GanttTask>,
  shownPlan: TaskPlan<GanttTask>,
  shown: ReadonlyMap<string, number>,
  { firstRow, rowCount }: Pick<GanttWindow, "firstRow" | "rowCount">,
  scale: GanttScale,
  start: number,
): Map<string, GanttLink> => {
  const found = new Map<string, GanttLink>();
  for (const { task } of plan.rows) {
    if (!task.waitsFor?.length) continue;
    const to = visibleTask(plan, shown, task.id);
    for (const from of task.waitsFor) {
      const first = plan.row(from) && visibleTask(plan, shown, from);
      if (to === undefined || first === undefined || first === to) continue;
      const [one, two] = [shown.get(first)!, shown.get(to)!];
      if (Math.max(one, two) < firstRow || Math.min(one, two) > firstRow + rowCount) continue;
      const [before, after] = [shownPlan.row(first), shownPlan.row(to)];
      if (!before?.span || !after?.span) continue;
      found.set(`${first} ${to}`, {
        early: shownPlan.row(task.id)!.startsBeforeEndOf.includes(from),
        d: linkPath(
          { row: one, span: before.span, milestone: before.milestone },
          { row: two, span: after.span, milestone: after.milestone },
          scale,
          start,
        ),
      });
    }
  }
  return found;
};

const arrows: Readonly<Record<string, string>> = {
  ArrowLeft: "ArrowRight",
  ArrowRight: "ArrowLeft",
};

const mirrored = (key: string, rtl: boolean) => (rtl ? (arrows[key] ?? key) : key);

const shownColumns = (root: HTMLElement | null | undefined, task: string) =>
  ganttColumns.filter((column) => (ganttCell(root, task, column)?.offsetWidth ?? 0) > 0);

const createFinder = () => {
  let typed = { text: "", at: 0 };
  return (key: string, rows: readonly PlannedTask<GanttTask>[], from: number) => {
    const now = performance.now();
    typed = { text: now - typed.at < 700 ? typed.text + key : key, at: now };
    const wanted = typed.text.toLocaleLowerCase();
    const offset = typed.text.length === 1 ? 1 : 0;
    for (let step = offset; step < rows.length + offset; step += 1) {
      const { task } = rows[(from + step) % rows.length]!;
      if (task.label.toLocaleLowerCase().startsWith(wanted)) return task.id;
    }
    return undefined;
  };
};

export interface GanttKeyHost {
  move: (event: KeyboardEvent, task: string, target: HTMLElement) => boolean;
  hold: (task: string) => void;
  root: () => HTMLElement | null | undefined;
  viewport: () => HTMLElement | null | undefined;
  plan: () => TaskPlan<GanttTask>;
  rows: () => readonly PlannedTask<GanttTask>[];
  shown: () => ReadonlyMap<string, number>;
  isCollapsed: (task: string) => boolean;
  toggle: (task: string, event: KeyboardEvent) => void;
  open: (task: string, target: HTMLElement, event: KeyboardEvent) => void;
  focus: (task: string, column: GanttColumn) => void;
}

export const createGanttKeys = (host: GanttKeyHost) => {
  const find = createFinder();
  const visits: string[] = [];

  const visit = (task: string, from: string) => {
    const target = visibleTask(host.plan(), host.shown(), task);
    if (target === undefined) return undefined;
    visits.push(from);
    return target;
  };
  const goTo = (task: string, from: string) => {
    const target = visit(task, from);
    if (target !== undefined) host.focus(target, "task");
  };

  const press = (
    event: KeyboardEvent,
    target: HTMLElement,
    task: string,
    column: GanttColumn,
  ): (() => void) | undefined => {
    const row = host.plan().row(task);
    if (!row) return undefined;
    const isParent = row.children.length > 0;
    const key = mirrored(event.key, isRtl(target));
    if (key === "Enter") {
      const waits = row.task.waitsFor?.filter((id) => host.plan().row(id)) ?? [];
      return column === "waitsFor" && waits.length === 1
        ? () => goTo(waits[0]!, task)
        : () => host.open(task, target, event);
    }
    if (key === " ")
      return () => {
        if (column === "timeline") host.hold(task);
        else if (isParent) host.toggle(task, event);
      };
    if (key === "Backspace") {
      const back = visits.pop();
      return back !== undefined && host.shown().has(back)
        ? () => host.focus(back, "waitsFor")
        : undefined;
    }
    if (column === "task" && isParent) {
      const isClosed = host.isCollapsed(task);
      if (key === (isClosed ? "ArrowRight" : "ArrowLeft")) return () => host.toggle(task, event);
    }
    if (column === "task" && key === "ArrowLeft" && row.task.parent !== undefined) {
      const above = visibleTask(host.plan(), host.shown(), row.task.parent);
      return () => {
        if (above !== undefined) host.focus(above, "task");
      };
    }
    const rows = host.rows();
    const columns = shownColumns(host.root(), task);
    const at = host.shown().get(task) ?? 0;
    const height = host.viewport()?.clientHeight ?? 0;
    const next = nextCell({ row: at, column: columns.indexOf(column) }, key, {
      rows: rows.length,
      columns: columns.length,
      page: Math.max(Math.floor(height / (ganttRowSize * rem())) - 2, 1),
      jump: event.ctrlKey || event.metaKey,
    });
    if (next) return () => host.focus(rows[next.row]!.task.id, columns[next.column]!);
    if (event.key.length !== 1 || event.ctrlKey) return undefined;
    const match = find(event.key, rows, at);
    return match === undefined ? undefined : () => host.focus(match, column);
  };

  return {
    visit,
    goTo,
    keydown: (event: KeyboardEvent, target: HTMLElement, task: string, column: GanttColumn) => {
      if (event.target !== target) return;
      if (event.repeat && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        return;
      }
      if (column === "timeline" && host.move(event, task, target)) return;
      if (event.altKey || (event.metaKey && event.key !== "Home" && event.key !== "End")) return;
      const run = press(event, target, task, column);
      if (!run) return;
      event.preventDefault();
      event.stopPropagation();
      run();
    },
  };
};

import {
  createWorkDays,
  dateOfDay,
  dayOf,
  type DaySpan,
  type WorkCalendar,
  type WorkDays,
} from "./days.ts";
import type { GanttTask, TaskChange, TaskDates, TaskMove, TaskMoveRequest } from "./tasks.ts";

export interface PlannedTask<T> {
  task: T;
  depth: number;
  children: readonly string[];
  span: DaySpan | undefined;
  milestone: boolean;
  slack: number | undefined;
  critical: boolean;
  startsBeforeEndOf: readonly string[];
}

export interface TaskPlan<T extends GanttTask> {
  rows: readonly PlannedTask<T>[];
  row: (id: string) => PlannedTask<T> | undefined;
  span: DaySpan | undefined;
  looped: readonly string[];
  move: (request: TaskMoveRequest) => TaskMoveResult<T> | undefined;
  wait: (task: string, from: string) => TaskWaitResult<T> | undefined;
}

export type TaskMoveResult<T> =
  | { status: "moved"; tasks: T[]; move: TaskMove }
  | { status: "blocked"; by: readonly string[] };

export type TaskWaitResult<T> =
  | { status: "moved"; tasks: T[]; move: TaskMove }
  | { status: "looped" };

interface Placed {
  span: DaySpan;
  milestone: boolean;
}

interface TaskLink {
  from: string;
  to: string;
  earlier: readonly string[];
  later: readonly string[];
}

const placeOf = ({ start, end }: GanttTask): Placed | undefined => {
  const first = start === undefined ? undefined : dayOf(start);
  const last = end === undefined ? first : dayOf(end);
  return first === undefined || last === undefined || last < first
    ? undefined
    : { span: { start: first, end: last + 1 }, milestone: end === undefined };
};

const waitsUntil = ({ span, milestone }: Placed) => (milestone ? span.end : span.start);

const kindOf = ({ milestone }: Placed) => (milestone ? "milestone" : "task");

const around = (spans: readonly DaySpan[]): DaySpan | undefined =>
  spans.length === 0
    ? undefined
    : spans.reduce((all, span) => ({
        start: Math.min(all.start, span.start),
        end: Math.max(all.end, span.end),
      }));

const addTo = <T>(lists: Map<string, T[]>, key: string, item: T) => {
  const list = lists.get(key);
  if (list) list.push(item);
  else lists.set(key, [item]);
};

const treeOf = <T extends GanttTask>(tasks: readonly T[]) => {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const under = new Map<string, T[]>();
  const roots: T[] = [];
  for (const task of byId.values()) {
    if (task.parent === undefined || !byId.has(task.parent)) roots.push(task);
    else addTo(under, task.parent, task);
  }
  const rows = new Map<string, { task: T; depth: number; children: string[] }>();
  for (const root of [...roots, ...byId.values()]) {
    const stack: { task: T; above?: string }[] = [{ task: root }];
    while (stack.length > 0) {
      const { task, above } = stack.pop()!;
      if (rows.has(task.id)) continue;
      const parent = above === undefined ? undefined : rows.get(above);
      parent?.children.push(task.id);
      rows.set(task.id, { task, depth: parent ? parent.depth + 1 : 0, children: [] });
      for (const child of under.get(task.id)?.toReversed() ?? [])
        stack.push({ task: child, above: task.id });
    }
  }
  const leaves = new Map<string, readonly string[]>();
  for (const [id, { children }] of [...rows].toReversed())
    leaves.set(id, children.length > 0 ? children.flatMap((child) => leaves.get(child)!) : [id]);
  return { rows: [...rows.values()], leaves };
};

type Step = string | TaskLink;

const sortByLinks = (ids: Iterable<string>, after: ReadonlyMap<string, readonly TaskLink[]>) => {
  const progress = new Map<Step, "open" | "done">();
  const order: Step[] = [];
  for (const first of ids) {
    const stack: Step[] = [first];
    while (stack.length > 0) {
      const step = stack.at(-1)!;
      if (progress.has(step)) {
        stack.pop();
        if (progress.get(step) === "open") order.push(step);
        progress.set(step, "done");
        continue;
      }
      progress.set(step, "open");
      const next = typeof step === "string" ? (after.get(step) ?? []) : step.later;
      for (const entry of next) if (!progress.has(entry)) stack.push(entry);
    }
  }
  return order.toReversed();
};

const linksOf = (
  rows: readonly { task: GanttTask }[],
  leaves: ReadonlyMap<string, readonly string[]>,
  placed: ReadonlyMap<string, Placed>,
) => {
  const all: TaskLink[] = [];
  for (const { task } of rows) {
    const later = leaves.get(task.id)!.filter((id) => placed.has(id));
    const own = new Set(later);
    for (const from of new Set(task.waitsFor)) {
      const earlier = (leaves.get(from) ?? []).filter((id) => placed.has(id));
      if (later.length === 0 || earlier.length === 0 || earlier.some((id) => own.has(id))) continue;
      all.push({ from, to: task.id, earlier, later });
    }
  }
  const leaving = (links: readonly TaskLink[]) => {
    const after = new Map<string, TaskLink[]>();
    for (const link of links) for (const id of link.earlier) addTo(after, id, link);
    return after;
  };
  const order = sortByLinks(placed.keys(), leaving(all));
  const position = new Map(order.map((step, index) => [step, index]));
  const forward = (link: TaskLink) => {
    const at = position.get(link)!;
    return (
      link.earlier.every((id) => position.get(id)! < at) &&
      link.later.every((id) => position.get(id)! > at)
    );
  };
  const links = all.filter(forward);
  const kept = new Set<Step>(links);
  return {
    links,
    order: order.filter((step) => typeof step === "string" || kept.has(step)),
    after: leaving(links),
    looped: [
      ...new Set(all.filter((link) => !kept.has(link)).flatMap(({ from, to }) => [from, to])),
    ],
  };
};

const datesOf = ({ span, milestone }: Placed): TaskDates =>
  milestone
    ? { start: dateOfDay(span.start) }
    : { start: dateOfDay(span.start), end: dateOfDay(span.end - 1) };

const startAt = ({ span, milestone }: Placed, day: number, work: WorkDays): Placed => {
  const start = work.onOrAfter(day);
  const length = Math.max(work.between(span.start, span.end), 1);
  return { milestone, span: { start, end: milestone ? start + 1 : work.endAfter(start, length) } };
};

const requested = (
  place: Placed,
  { start, end }: TaskMoveRequest,
  work: WorkDays,
): Placed | undefined => {
  const first = start === undefined ? undefined : dayOf(start);
  const last = end === undefined ? undefined : dayOf(end);
  if ((start !== undefined && first === undefined) || (end !== undefined && last === undefined))
    return undefined;
  const stays = first === undefined || first === place.span.start;
  const moved = stays ? place : startAt(place, first, work);
  if (last === undefined) return moved;
  if (last < (first ?? place.span.start)) return undefined;
  const from = moved.span.start;
  const until = Math.max(work.onOrBefore(last), from) + 1;
  return { milestone: place.milestone && until === from + 1, span: { start: from, end: until } };
};

export const planTasks = <T extends GanttTask>(
  tasks: readonly T[],
  calendar: WorkCalendar = {},
): TaskPlan<T> => {
  const work = createWorkDays(calendar);
  const { rows, leaves } = treeOf(tasks);
  const placed = new Map<string, Placed>();
  for (const { task, children } of rows) {
    const place = children.length > 0 ? undefined : placeOf(task);
    if (place) placed.set(task.id, place);
  }
  const { links, order, after, looped } = linksOf(rows, leaves, placed);
  const waiting = new Set(links.flatMap(({ later }) => later));
  const whole = around([...placed.values()].map(({ span }) => span));

  const freesAt = (id: string, { span, milestone }: Placed, forMilestone: boolean) =>
    milestone && !forMilestone && !waiting.has(id) ? span.start : span.end;
  const latest = (link: TaskLink, forMilestone: boolean, skip?: ReadonlyMap<string, Placed>) =>
    link.earlier.reduce(
      (day, id) =>
        skip?.has(id) ? day : Math.max(day, freesAt(id, placed.get(id)!, forMilestone)),
      -Infinity,
    );

  const slack = new Map<string, number>();
  const linkSlack = new Map<TaskLink, { task: number; milestone: number }>();
  for (const step of order.toReversed()) {
    if (typeof step !== "string") {
      const left = { task: Infinity, milestone: Infinity };
      for (const id of step.later) {
        const place = placed.get(id)!;
        const kind = kindOf(place);
        const days = work.between(whole!.start, waitsUntil(place)) + slack.get(id)!;
        left[kind] = Math.min(left[kind], days);
      }
      linkSlack.set(step, left);
      continue;
    }
    const place = placed.get(step)!;
    let left = work.between(place.span.end, whole!.end);
    for (const link of after.get(step) ?? []) {
      const { task, milestone } = linkSlack.get(link)!;
      left = Math.min(
        left,
        task - work.between(whole!.start, freesAt(step, place, false)),
        milestone - work.between(whole!.start, freesAt(step, place, true)),
      );
    }
    slack.set(step, left);
  }

  const early = new Map<string, string[]>();
  for (const link of links) {
    const free = { task: latest(link, false), milestone: latest(link, true) };
    const starts = link.later.some((id) => {
      const place = placed.get(id)!;
      return waitsUntil(place) < free[kindOf(place)];
    });
    if (starts) addTo(early, link.to, link.from);
  }

  const planned = rows.map(({ task, depth, children }): PlannedTask<T> => {
    const held = leaves.get(task.id)!.filter((id) => placed.has(id));
    const left = held.length > 0 ? Math.min(...held.map((id) => slack.get(id)!)) : undefined;
    return {
      task,
      depth,
      children,
      span: around(held.map((id) => placed.get(id)!.span)),
      milestone: children.length === 0 && (placed.get(task.id)?.milestone ?? false),
      slack: left === undefined ? undefined : Math.max(left, 0),
      critical: left !== undefined && left <= 0,
      startsBeforeEndOf: early.get(task.id) ?? [],
    };
  });
  const byId = new Map(planned.map((row) => [row.task.id, row]));

  const firstMoves = (request: TaskMoveRequest): Map<string, Placed> | undefined => {
    const row = byId.get(request.task);
    if (!row?.span) return undefined;
    if (row.children.length === 0) {
      const next = requested(placed.get(request.task)!, request, work);
      return next && new Map([[request.task, next]]);
    }
    const start = request.start === undefined ? undefined : dayOf(request.start);
    if (start === undefined || request.end !== undefined) return undefined;
    const from = work.onOrAfter(row.span.start);
    const to = work.onOrAfter(start);
    const days = work.between(from, to);
    if (days === 0) return undefined;
    const shift = (day: number) => {
      const at = work.onOrAfter(day);
      if (days >= 0) return work.onOrAfter(work.endAfter(at, days));
      let back = at;
      for (let left = -days; left > 0; left -= 1) back = work.onOrBefore(back - 1);
      return back;
    };
    return new Map(
      leaves
        .get(request.task)!
        .filter((id) => placed.has(id))
        .map((id) => {
          const place = placed.get(id)!;
          return [id, startAt(place, shift(place.span.start), work)];
        }),
    );
  };

  const move = (request: TaskMoveRequest): TaskMoveResult<T> | undefined => {
    const moved = firstMoves(request);
    if (!moved) return undefined;
    const by = links.filter((link) => {
      const starts = link.later.filter(
        (id) => moved.has(id) && waitsUntil(moved.get(id)!) < waitsUntil(placed.get(id)!),
      );
      if (starts.length === 0) return false;
      const free = { task: latest(link, false, moved), milestone: latest(link, true, moved) };
      return starts.some((id) => {
        const next = moved.get(id)!;
        return waitsUntil(next) < free[kindOf(next)];
      });
    });
    if (by.length > 0) return { status: "blocked", by: [...new Set(by.map(({ from }) => from))] };

    for (const link of order) {
      if (typeof link === "string") continue;
      const pushing = link.earlier.filter(
        (id) => moved.has(id) && moved.get(id)!.span.end > placed.get(id)!.span.end,
      );
      if (pushing.length === 0) continue;
      const until = (forMilestone: boolean) =>
        pushing.reduce(
          (day, id) => Math.max(day, freesAt(id, moved.get(id)!, forMilestone)),
          -Infinity,
        );
      const free = { task: until(false), milestone: until(true) };
      for (const id of link.later) {
        const place = moved.get(id) ?? placed.get(id)!;
        const day = free[kindOf(place)];
        if (waitsUntil(place) < day)
          moved.set(id, startAt(place, place.milestone ? day - 1 : day, work));
      }
    }

    const changes = [...moved].flatMap(([id, next]): TaskChange[] => {
      const { span } = placed.get(id)!;
      return span.start === next.span.start && span.end === next.span.end
        ? []
        : [{ task: id, from: datesOf(placed.get(id)!), to: datesOf(next) }];
    });
    if (changes.length === 0) return undefined;
    const dates = new Map(changes.map(({ task, to }) => [task, to]));
    return {
      status: "moved",
      tasks: tasks.map((task) => (dates.has(task.id) ? { ...task, ...dates.get(task.id) } : task)),
      move: { task: request.task, changes },
    };
  };

  const wait = (task: string, from: string): TaskWaitResult<T> | undefined => {
    const own = byId.get(task);
    const first = byId.get(from);
    if (!own || !first || own.task.waitsFor?.includes(from)) return undefined;
    const inside = new Set(leaves.get(task));
    if (leaves.get(from)!.some((id) => inside.has(id))) return { status: "looped" };
    const linked = tasks.map((entry) =>
      entry.id === task ? { ...entry, waitsFor: [...(entry.waitsFor ?? []), from] } : entry,
    );
    const next = planTasks(linked, calendar);
    if (next.looped.some((id) => !looped.includes(id))) return { status: "looped" };
    const isEarly = (plan: TaskPlan<T>) => plan.row(task)!.startsBeforeEndOf.includes(from);
    if (isEarly(next))
      for (const day of [first.span!.end - 1, first.span!.end]) {
        const result = next.move({ task, start: dateOfDay(day) });
        if (result?.status === "moved" && !isEarly(planTasks(result.tasks, calendar)))
          return result;
      }
    return { status: "moved", tasks: linked, move: { task, changes: [] } };
  };

  return { rows: planned, row: (id) => byId.get(id), span: whole, looped, move, wait };
};

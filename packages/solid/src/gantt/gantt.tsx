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
  activeGanttCell,
  createGanttKeys,
  createGanttText,
  createTaskMoves,
  dayOf,
  daysInWindow,
  firstGanttWindow,
  focusGanttCell,
  freeDays,
  ganttCell,
  ganttColumns,
  ganttDaySize,
  ganttLinks,
  ganttRange,
  ganttRowSize,
  ganttScales,
  ganttTicks,
  ganttWindow,
  isLate,
  rowsInWindow,
  scrollByDays,
  scrollToDay,
  shownTasks,
  visibleTask,
  waitsOf,
  type DaySpan,
  type GanttChangeDetails,
  type GanttColumn,
  type GanttPlace,
  type GanttScale,
  type GanttTask,
  type PlannedTask,
  type TaskBlock,
  type TaskMoveRequest,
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

const layer = "bars";
const track = "all";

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

  const moves = createMemo(() => createTaskMoves(tasks(), merged.calendar));
  const plan = () => moves().plan;
  const words = createMemo(() => createGanttText(t, locale()));
  const canMove = (task: T) =>
    typeof merged.editable === "function" ? merged.editable(task) : merged.editable;

  const [pending, setPending] = createSignal<TaskMoveRequest | null>(null);
  const [problem, setProblem] = createSignal<TaskBlock | null>(null);

  type Answer = "moved" | "same" | "refused" | "blocked" | "asks";
  const apply = (request: TaskMoveRequest, details: ChangeDetails): Answer => {
    const result = moves().result(request);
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
    if (moves().others(request).length === 0) return apply(request, details);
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
      if (!row || !canMove(row.task) || saving()?.from === tasks()) return undefined;
      const fitted = moves().fit(task, shift, from, by);
      if (!fitted) return undefined;
      if ("shift" in fitted) {
        setProblem(null);
        return fitted.shift;
      }
      setProblem(fitted.blocked);
      if (by === "key")
        announce(words().blocked(plan(), fitted.blocked), { priority: "assertive" });
      return undefined;
    },
    shift: (task: string, shift: SpanShift, details: ChangeDetails) => {
      const request = moves().request(task, shift);
      const answer = request ? change(request, details) : "same";
      return answer === "asks" ? ("asks" as const) : answer === "moved";
    },
    message: (type: "grab" | "move" | "drop" | "cancel", task: string, shift: SpanShift) =>
      words().spoken(type, moves(), task, moves().request(task, shift)),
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
    if (current) return moves().request(current.id, current.shift);
    const saved = saving();
    return pending() ?? (saved?.from === tasks() ? saved.request : undefined);
  });
  const preview = createMemo(() => moves().preview(previewed()));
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

  const [activeCell, setActiveCell] = createSignal<{ task: string; column: GanttColumn } | null>(
    null,
  );
  const active = createMemo(
    (before: GanttPlace | undefined) => activeGanttCell(plan(), indexOf(), activeCell(), before),
    {
      equals: (one, other) =>
        one?.task === other?.task && one?.column === other?.column && one?.at === other?.at,
    },
  );

  const [firstRow, setFirstRow] = createSignal(firstGanttWindow.firstRow);
  const [rowCount, setRowCount] = createSignal(firstGanttWindow.rowCount);
  const [days, setDays] = createSignal<DaySpan>(firstGanttWindow.days, { equals: sameSpan });
  let seen = { top: 0, left: 0 };
  const look = () => {
    const view = ganttWindow(viewport, untrack(scale));
    if (!viewport || !view) return;
    seen = { top: viewport.scrollTop, left: viewport.scrollLeft };
    setFirstRow(view.firstRow);
    setRowCount(view.rowCount);
    setDays(view.days);
  };
  const windowIds = createMemo(
    () => rowsInWindow(rowIds(), { firstRow: firstRow(), rowCount: rowCount() }, active()),
    { equals: sameList },
  );
  createEffect(windowIds, () => {
    if (viewport?.contains(document.activeElement)) viewport.scrollTo(seen);
  });
  const within = createMemo(() => daysInWindow(range(), days()), { equals: sameSpan });
  const ticks = createMemo(() =>
    ganttTicks(within(), scale(), { locale: locale(), weekStartsOn: merged.weekStartsOn }),
  );
  const free = createMemo(() => (scale() === "month" ? [] : freeDays(within(), moves().works)));

  const visibleOf = (task: string) => visibleTask(plan(), indexOf(), task);
  const links = createMemo(() =>
    ganttLinks(
      plan(),
      shownPlan(),
      indexOf(),
      { firstRow: firstRow(), rowCount: rowCount() },
      scale(),
      range().start,
    ),
  );
  const linkIds = createMemo(() => [...links().keys()], { equals: sameList });

  const cell = (task: string, column: GanttColumn) => ganttCell(root, task, column);
  const focusCell = (task: string, column: GanttColumn) => {
    setActiveCell({ task, column });
    queueMicrotask(() => focusGanttCell(root, task, column));
  };
  let focusWithin = false;
  createEffect(
    () => [active(), windowIds()] as const,
    ([current], last) => {
      if (!focusWithin || !current) return;
      const preventScroll = current === last?.[0];
      queueMicrotask(() => {
        if (document.activeElement === document.body)
          cell(current.task, current.column)?.focus({ preventScroll });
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

  let visiting: string | undefined;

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

  const keys = createGanttKeys({
    move: (event, task, target) => api.keydown(event, task, target),
    hold: (task) => api.hold(task),
    root: () => root,
    viewport: () => viewport,
    plan,
    rows,
    shown: indexOf,
    isCollapsed: (task) => collapsed().has(task),
    toggle: (task, event) =>
      toggle(task, createChange("toggle-key", { source: "keyboard", event })),
    open: (task, target, event) =>
      open(task, target, createChange("press", { source: "keyboard", event })),
    focus: focusCell,
  });

  const announceBack = ({ task, span }: PlannedTask<T>) =>
    announce(t("gantt.cancel", { task: task.label, when: words().when(span) }), {
      priority: "assertive",
    });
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
      announce(t("gantt.drop", { task: row.task.label, when: words().when(next) }), {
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
    if (at !== undefined && viewport) scrollToDay(viewport, at - range().start, scale());
  };
  createEffect(
    () => ({ start: range().start, scale: scale() }),
    ({ start, scale: size }, before) => {
      if (before && viewport && before.scale === size)
        scrollByDays(viewport, before.start - start, size);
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
        data-tone={
          bar.row.startsBeforeEndOf.length > 0 || isLate(bar.row, today()) ? "danger" : undefined
        }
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

  const note = (row: PlannedTask<T>) => words().note(plan(), row, isLate(row, today()));
  const when = (span: DaySpan | undefined) => words().when(span);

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
    const waits = createMemo(() => (row() ? waitsOf(plan(), row()!).map((task) => task.id) : []), {
      equals: sameList,
    });
    const cellProps = (column: GanttColumn) => ({
      class: "culmen-gantt__cell",
      "data-column": column,
      get tabindex() {
        return activeColumn() === column ? 0 : -1;
      },
      onKeyDown: (event: KeyboardEvent) =>
        keys.keydown(event, event.currentTarget as HTMLElement, item.id, column),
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
                    <span class="culmen-gantt__link" onClick={() => keys.goTo(entry, item.id)}>
                      {plan().row(entry)?.task.label}
                    </span>
                  </>
                )}
              </For>
            </div>
            <div {...cellProps("timeline")} role="gridcell" onFocusOut={() => api.release()}>
              <span class="culmen-gantt__brief">{words().brief(plan(), shown(), waits())}</span>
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
    if (reason) return words().blocked(plan(), reason);
    const current = preview();
    if (!current || current.others.length === 0 || (saving() && !pending() && !moving()))
      return undefined;
    return pending()
      ? words().question(plan(), current)
      : words().alsoMoves(plan(), current.others);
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
              <For each={ganttColumns}>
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
                    waits={waitsOf(plan(), row())}
                    onVisit={(task) => {
                      visiting = keys.visit(task, row().task.id);
                      if (visiting !== undefined) setActiveCell({ task: visiting, column: "task" });
                    }}
                    endFrom={(from) => moves().endFrom(row().task.id, from)}
                    workday={(date, side) => moves().workday(date, side)}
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
                      const reason = moves().result(request);
                      return result === "blocked" && reason?.status === "blocked"
                        ? words().blocked(plan(), { task: request.task, by: reason.by })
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

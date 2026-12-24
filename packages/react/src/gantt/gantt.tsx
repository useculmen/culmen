"use client";

import { attributeChange, createChange, ganttMessages, type ChangeDetails } from "@culmen/core";
import {
  activeGanttCell,
  createGanttKeys,
  createGanttText,
  createTaskMoves,
  focusGanttCell,
  ganttCell,
  ganttScales,
  ganttWindow,
  scrollToDay,
  shownTasks,
  visibleTask,
  type GanttChangeDetails,
  type GanttColumn,
  type GanttScale,
  type GanttTask,
  type PlannedTask,
  type TaskMoveRequest,
} from "@culmen/core/engines/time";
import { announce, timePrimitive } from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import {
  memo,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useMovingStore } from "../moving.ts";
import { mergeRefs } from "../refs.ts";
import { useStableActions } from "../stable-actions.ts";
import { useStableHandle } from "../stable-handle.ts";
import { useKept } from "../use-kept.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { GanttBody } from "./gantt-body.tsx";
import { GanttGrid } from "./gantt-grid.tsx";
import { GanttHead } from "./gantt-head.tsx";
import { GanttOpenTask } from "./gantt-open-task.tsx";
import {
  createGanttStore,
  type GanttStore,
  ganttLayer,
  ganttTrack,
  useGanttChart,
  useToday,
} from "./gantt-state.ts";
import { GanttStatus } from "./gantt-status.tsx";
import { GanttTimeline } from "./gantt-timeline.tsx";
import type { GanttProps } from "./types.ts";

type Answer = "moved" | "same" | "refused" | "blocked" | "asks";

const loadEditor = () => import("./gantt-editor.tsx");

const Head = memo(GanttHead) as typeof GanttHead;
const Timeline = memo(GanttTimeline) as typeof GanttTimeline;
const Body = memo(GanttBody) as typeof GanttBody;

const layersOf = (store: GanttStore) => ({
  [ganttLayer]: {
    axis: "x" as const,
    tracks: [ganttTrack],
    get length() {
      const { start, end } = store.frame().range;
      return end - start;
    },
    step: 1,
  },
});

const pressed = (event: MouseEvent, reason: string) =>
  createChange(reason, {
    source: event.detail === 0 ? "keyboard" : "mouse",
    event: event.nativeEvent,
  });

export function Gantt<T extends GanttTask>({
  tasks: given,
  defaultTasks,
  onTasksChange,
  scale: givenScale,
  defaultScale = "week",
  onScaleChange,
  collapsed: givenCollapsed,
  defaultCollapsed,
  onCollapsedChange,
  calendar: givenCalendar,
  weekStartsOn = 1,
  now,
  editable = true,
  critical = false,
  toolbar,
  onTaskPress,
  children,
  className,
  ref,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...rest
}: GanttProps<T>) {
  const { t, locale } = useMessages(ganttMessages);
  const hintId = useId();
  const [ownTasks, setOwnTasks] = useState<readonly T[]>(() => defaultTasks ?? []);
  const [ownScale, setOwnScale] = useState(defaultScale);
  const [ownCollapsed, setOwnCollapsed] = useState<readonly string[]>(() => defaultCollapsed ?? []);
  const tasks = given ?? ownTasks;
  const scale = givenScale ?? ownScale;
  const calendar = useKept(givenCalendar);
  const closed = useKept(givenCollapsed ?? ownCollapsed);
  const collapsed = useMemo(() => new Set(closed), [closed]);
  const today = useToday(now);
  const moves = useMemo(() => createTaskMoves(tasks, calendar), [tasks, calendar]);
  const view = useMemo(() => {
    const rows = shownTasks(moves.plan.rows, collapsed);
    const shown = new Map(rows.map((row, index) => [row.task.id, index]));
    return { moves, rows, shown, scale, weekStartsOn, today };
  }, [moves, collapsed, scale, weekStartsOn, today]);

  const root = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const visiting = useRef<string | undefined>(undefined);
  const [store] = useState(createGanttStore);
  const [layers] = useState(() => layersOf(store));

  const { plan } = moves;
  const text = () => createGanttText(t, locale);
  const canMove = (task: T) => (typeof editable === "function" ? editable(task) : editable);

  const apply = (request: TaskMoveRequest, details: ChangeDetails): Answer => {
    const result = moves.result(request);
    if (!result) return "same";
    if (result.status === "blocked") return "blocked";
    const attributed = Object.defineProperty(attributeChange(details), "move", {
      value: result.move,
      enumerable: true,
    }) as GanttChangeDetails;
    onTasksChange?.(result.tasks, attributed);
    if (details.canceled) return "refused";
    setOwnTasks(result.tasks);
    return "moved";
  };
  const change = (request: TaskMoveRequest, details: ChangeDetails): Answer => {
    if (moves.others(request).length === 0) return apply(request, details);
    store.set({ asked: request });
    return "asks";
  };

  const handle = usePrimitive(timePrimitive, {
    layers,
    settled: tasks,
    layerOf: (task) => (plan.row(task)?.span ? ganttLayer : undefined),
    fit: (task, shift, from, by) => {
      const row = plan.row(task);
      if (!row || !canMove(row.task) || store.get().saving?.from === tasks) return undefined;
      const fitted = moves.fit(task, shift, from, by);
      if (!fitted) return undefined;
      if ("shift" in fitted) {
        store.set({ problem: null });
        return fitted.shift;
      }
      store.set({ problem: fitted.blocked });
      if (by === "key") announce(text().blocked(plan, fitted.blocked), { priority: "assertive" });
      return undefined;
    },
    shift: (task, shift, details) => {
      const request = moves.request(task, shift);
      const answer = request ? change(request, details) : "same";
      return answer === "asks" ? "asks" : answer === "moved";
    },
    message: (type, task, shift) => text().spoken(type, moves, task, moves.request(task, shift)),
  });
  const engine = useStableHandle(handle);
  const chart = useGanttChart(store, useMovingStore(engine.instance, tasks));
  useLayoutEffect(() => {
    let isDragging = false;
    return engine.instance.subscribe(() => {
      const { moving } = engine.instance.get();
      const wasDragging = isDragging;
      isDragging = moving?.by === "pointer" && !moving.dropped;
      if (!moving) store.set({ problem: null });
      else if (!moving.dropped)
        store.set({
          asked: null,
          ...(isDragging && !wasDragging && { heldSpan: store.frame().span }),
        });
      if (moving?.by === "key" && !moving.dropped)
        queueMicrotask(() =>
          engine.api.element(moving.id)?.scrollIntoView({ block: "nearest", inline: "nearest" }),
        );
    });
  }, [engine, store]);

  const setCell = (task: string, column: GanttColumn) => {
    const { cell } = store.get();
    if (cell?.task !== task || cell.column !== column)
      store.set({ cell: { task, column }, before: { task, at: view.shown.get(task) ?? 0 } });
  };
  const focusCell = (task: string, column: GanttColumn) => {
    setCell(task, column);
    queueMicrotask(() => focusGanttCell(root.current, task, column));
  };
  const open = (task: string, anchor: HTMLElement, details: ChangeDetails) => {
    onTaskPress?.(plan.row(task)!.task, details);
    if (details.canceled) return;
    store.set({ opened: { task, anchor } });
    if (store.get().editor) return;
    void loadEditor().then(
      (editor) => store.set({ editor }),
      (error: unknown) => {
        store.set({ opened: null });
        throw error;
      },
    );
  };
  const toggle = (task: string, details: ChangeDetails) => {
    const next = new Set(collapsed);
    if (!next.delete(task)) next.add(task);
    onCollapsedChange?.([...next], details);
    if (!details.canceled) setOwnCollapsed([...next]);
  };
  const setScale = (next: GanttScale, details: ChangeDetails) => {
    onScaleChange?.(next, details);
    if (!details.canceled) setOwnScale(next);
  };
  const announceBack = ({ task, span }: PlannedTask<T>) =>
    announce(t("gantt.cancel", { task: task.label, when: text().when(span) }), {
      priority: "assertive",
    });

  const host = useStableActions({
    move: (event: globalThis.KeyboardEvent, task: string, target: HTMLElement) =>
      engine.api.keydown(event, task, target),
    hold: (task: string) => void engine.api.hold(task),
    root: () => root.current,
    viewport: () => viewport.current,
    plan: () => plan,
    rows: () => view.rows,
    shown: () => view.shown,
    isCollapsed: (task: string) => collapsed.has(task),
    toggle: (task: string, event: globalThis.KeyboardEvent) =>
      toggle(task, createChange("toggle-key", { source: "keyboard", event })),
    open: (task: string, target: HTMLElement, event: globalThis.KeyboardEvent) =>
      open(task, target, createChange("press", { source: "keyboard", event })),
    focus: focusCell,
  });
  const [keys] = useState(() => createGanttKeys(host));

  const actions = useStableActions({
    press: (event: KeyboardEvent<HTMLElement>, task: string, column: GanttColumn) => {
      keys.keydown(event.nativeEvent, event.currentTarget, task, column);
      if (event.nativeEvent.cancelBubble) event.stopPropagation();
    },
    enter: setCell,
    leaveTimeline: () => engine.api.release(),
    pressToggle: (task: string, event: MouseEvent) => toggle(task, pressed(event, "toggle-press")),
    pressName: (task: string, event: MouseEvent) => {
      const cell = ganttCell(root.current, task, "task");
      if (cell) open(task, cell, pressed(event, "press"));
    },
    pressBar: (task: string, event: MouseEvent) => {
      const cell = ganttCell(root.current, task, "timeline");
      setCell(task, "timeline");
      if (cell) open(task, cell, pressed(event, "press"));
    },
    goTo: keys.goTo,
    keepScroll: (rows: string) => {
      const { drawn, top, left } = store.frame();
      store.remember({ drawn: rows });
      if (rows !== drawn && viewport.current?.contains(document.activeElement))
        viewport.current.scrollTo({ top, left });
    },
    keepFocus: (task: string, column: GanttColumn) => {
      if (!store.frame().hasFocus) return;
      queueMicrotask(() => {
        if (document.activeElement === document.body)
          ganttCell(root.current, task, column)?.focus();
      });
    },
    look: () => {
      const window = ganttWindow(viewport.current, scale);
      if (!viewport.current || !window) return;
      store.remember({ top: viewport.current.scrollTop, left: viewport.current.scrollLeft });
      store.set({ window });
    },
    bindConfirm: (button: HTMLButtonElement | null) => {
      store.remember({ confirm: button });
      queueMicrotask(() => button?.focus());
    },
    answer: (confirmed: boolean, { nativeEvent: event }: MouseEvent | KeyboardEvent) => {
      const { asked } = store.get();
      if (!asked) return;
      const next = moves.preview(asked)?.plan.row(asked.task)?.span;
      const byMouse = event instanceof globalThis.MouseEvent && event.detail > 0;
      const details = createChange("confirm-press", {
        source: byMouse ? "mouse" : "keyboard",
        event,
      });
      store.set({ asked: null });
      const hasMoved = confirmed && apply(asked, details) === "moved";
      if (hasMoved && given) store.set({ saving: { request: asked, from: tasks } });
      const row = plan.row(asked.task);
      if (!row) return;
      if (hasMoved)
        announce(t("gantt.drop", { task: row.task.label, when: text().when(next) }), {
          priority: "assertive",
        });
      else announceBack(row);
      const target = visibleTask(plan, view.shown, asked.task);
      if (target !== undefined) focusCell(target, "timeline");
    },
    dropQuestion: (hasFocus: boolean) => {
      const { asked, cell, before } = store.get();
      if (!asked) return;
      store.set({ asked: null });
      const row = plan.row(asked.task);
      if (row) announceBack(row);
      if (!hasFocus) return;
      const target = visibleTask(plan, view.shown, asked.task);
      const active = activeGanttCell(plan, view.shown, cell, before);
      if (target !== undefined) focusCell(target, "timeline");
      else if (active) focusCell(active.task, active.column);
    },
    visit: (task: string, from: string) => {
      visiting.current = keys.visit(task, from);
      if (visiting.current !== undefined) setCell(visiting.current, "task");
    },
    returnTo: () => {
      const visited =
        visiting.current === undefined
          ? undefined
          : ganttCell(root.current, visiting.current, "task");
      visiting.current = undefined;
      const { confirm } = store.frame();
      const anchor = store.get().opened?.anchor;
      return [visited, confirm, anchor].find((element) => element?.isConnected) ?? undefined;
    },
    submit: (request: TaskMoveRequest, event: Event) => {
      const answer = change(request, createChange("submit", { source: "keyboard", event }));
      const result = moves.result(request);
      if (answer === "blocked" && result?.status === "blocked")
        return text().blocked(plan, { task: request.task, by: result.by });
      return answer === "refused" ? t("gantt.refused") : undefined;
    },
  });

  useLayoutEffect(() => {
    const watcher = new ResizeObserver(actions.look);
    watcher.observe(viewport.current!);
    return () => watcher.disconnect();
  }, [actions]);

  return (
    <div {...rest} ref={attach} className={classes("culmen-gantt", className)} data-scale={scale}>
      <span className="culmen-gantt__hint" id={hintId}>
        {t("gantt.hint")}
      </span>
      <div className="culmen-gantt__toolbar">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (today !== undefined && viewport.current)
              scrollToDay(viewport.current, today - store.frame().range.start, scale);
          }}
        >
          {t("gantt.today")}
        </Button>
        <ToggleGroup
          aria-label={t("gantt.scale")}
          value={[scale]}
          onValueChange={(value, details) => {
            const next = value.find((entry) => entry !== scale);
            if (next) setScale(next as GanttScale, details);
            else details.cancel();
          }}
        >
          {ganttScales.map((entry) => (
            <Toggle key={entry} value={entry} variant="outline" size="sm">
              {t(`gantt.${entry}`)}
            </Toggle>
          ))}
        </ToggleGroup>
        {toolbar}
      </div>
      <div
        className="culmen-gantt__viewport"
        ref={viewport}
        onScroll={actions.look}
        onFocus={() => store.remember({ hasFocus: true })}
        onBlur={({ target }) =>
          queueMicrotask(() => {
            if (target.isConnected && !viewport.current?.contains(document.activeElement))
              store.remember({ hasFocus: false });
          })
        }
      >
        <GanttGrid
          chart={chart}
          view={view}
          viewport={viewport}
          look={actions.look}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={hintId}
        >
          <Head chart={chart} view={view} />
          <Timeline chart={chart} view={view} handle={engine} calendar={calendar} />
          <Body
            chart={chart}
            view={view}
            handle={engine}
            actions={actions}
            collapsed={collapsed}
            editable={editable}
            critical={critical}
          />
        </GanttGrid>
      </div>
      <GanttStatus
        chart={chart}
        moves={moves}
        bindConfirm={actions.bindConfirm}
        answer={actions.answer}
        dropQuestion={actions.dropQuestion}
      />
      <GanttOpenTask
        chart={chart}
        view={view}
        editable={editable}
        content={children}
        onVisit={actions.visit}
        onMove={actions.submit}
        returnTo={actions.returnTo}
      />
    </div>
  );
}

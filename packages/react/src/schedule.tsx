"use client";

import { createChange, schedulerMessages, type ChangeDetails } from "@culmen/core";
import {
  formatEvents,
  formatPeriod,
  isPlainMove,
  landedEvent,
  movePlain,
  occurrencesIn,
  offerMove,
  pressChange,
  stepDate,
  type EventMove,
  type EventMoveRequest,
  type EventsChange,
  type RepeatQuestion,
  type RepeatScope,
  type ScheduledEvent,
  type ScheduleResource,
  type SchedulerView,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  announce,
  createKeptFocus,
  keepFocus,
  type KeptFocusOptions,
  type ShownSpans,
  type SpanPlan,
  type timePrimitive,
} from "@culmen/core/engines/time-primitive";
import { chevronLeftIcon, chevronRightIcon, repeatIcon } from "@culmen/icons";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Button } from "./button/button.tsx";
import { useHydrated } from "./hydrated.ts";
import { Icon } from "./icon/icon.tsx";
import { IconButton } from "./icon-button/icon-button.tsx";
import { useMessages } from "./locale/locale.tsx";
import { useMoving, type MovingStore } from "./moving.ts";
import { Part } from "./part.tsx";
import { todayOf, useFirstDate, useTimeZone } from "./schedule-clock.ts";
import type { ScheduleProps } from "./schedule-types.ts";
import { useSpeaker } from "./speak.ts";
import { useStableActions } from "./stable-actions.ts";
import { ToggleGroup } from "./toggle-group/toggle-group.tsx";
import { Toggle } from "./toggle/toggle.tsx";

const loadEditor = () => import("./scheduler/scheduler-editor.tsx");

const loadRepeats = () => import("./schedule-repeats.tsx");

const loadRepeat = () => import("./repeat-field/repeat-field.tsx");

type LoadedEditor = Awaited<ReturnType<typeof loadEditor>>;

type LoadedRepeats = Awaited<ReturnType<typeof loadRepeats>>;

type LoadedRepeat = Awaited<ReturnType<typeof loadRepeat>>;

interface ShownQuestion extends RepeatQuestion {
  event: string;
  title: string;
}

export type TimeHandle = PrimitiveHandle<typeof timePrimitive>;

const createLanding = <T extends ScheduledEvent>() => {
  let last: EventMove | undefined;
  return {
    last: () => last,
    note: (move: EventMove | undefined) => {
      last = move;
    },
    find: (events: readonly T[], zone: { timeZone: string }) =>
      last && landedEvent(events, last, zone),
  };
};

export function useSchedule<T extends ScheduledEvent, V extends SchedulerView>({
  events: givenEvents,
  defaultEvents,
  onEventsChange,
  view: givenView,
  defaultView = "week" as V,
  onViewChange,
  date: givenDate,
  defaultDate,
  onDateChange,
  timeZone: givenTimeZone,
  now,
  editable = true,
  repeatable = false,
  onEventPress,
  daysOf,
}: ScheduleProps<T, V> & { daysOf: (view: V, date: string) => readonly string[] }) {
  const { t, locale } = useMessages(schedulerMessages);
  const isHydrated = useHydrated();
  const [ownEvents, setOwnEvents] = useState<readonly T[]>(() => defaultEvents ?? []);
  const [ownView, setOwnView] = useState<SchedulerView>(defaultView);
  const timeZone = useTimeZone(givenTimeZone);
  const firstDate = useFirstDate({ now, timeZone });
  const [ownDate, setOwnDate] = useState(defaultDate);
  const [landing] = useState(createLanding<T>);
  const [Editor, setEditor] = useState<LoadedEditor>();
  const [opened, setOpened] = useState<{ event: string; anchor: HTMLElement } | null>(null);
  const [Repeat, setRepeat] = useState<LoadedRepeat>();
  const [Repeats, setRepeats] = useState<LoadedRepeats>();
  const [question, setQuestion] = useState<ShownQuestion | null>(null);
  const answerRef = useRef<HTMLButtonElement>(null);
  const isWaiting = !isHydrated && (givenDate ?? defaultDate ?? now) === undefined;
  const stored = givenEvents ?? ownEvents;
  const date = isWaiting ? "" : (givenDate ?? ownDate ?? firstDate);
  const view = givenView ?? (ownView as V);
  const days = daysOf(view, date);
  const start = days[0] ?? "";
  const end = days.at(-1) ?? "";
  const events = useMemo(
    () => occurrencesIn(stored, { start, end }, { timeZone }),
    [stored, start, end, timeZone],
  );
  const storedById = useMemo(() => new Map(stored.map((event) => [event.id, event])), [stored]);
  const seriesOf = (event: T) => {
    if (event.repeat !== undefined) return event;
    return event.series === undefined || storedById.has(event.id)
      ? undefined
      : storedById.get(event.series);
  };
  const landed = () => landing.find(events, { timeZone });
  const format = useMemo(() => formatEvents({ timeZone, locale }), [timeZone, locale]);

  const actions = useStableActions({
    setDate: (next: string, details: ChangeDetails) => {
      onDateChange?.(next, details);
      if (!details.canceled) setOwnDate(next);
    },
    setView: (next: SchedulerView, details: ChangeDetails) => {
      onViewChange?.(next as V, details);
      if (!details.canceled) setOwnView(next);
    },
    open: (event: string, anchor: HTMLElement, pressed: globalThis.MouseEvent) => {
      const details = pressChange(pressed);
      onEventPress?.(
        events.find(({ id }) => id === event)!,
        details,
      );
      if (details.canceled) return;
      setOpened({ event, anchor });
      const needsRepeat = repeatable && !Repeat;
      if (Editor && !needsRepeat) return;
      void Promise.all([loadEditor(), needsRepeat ? loadRepeat() : undefined]).then(
        ([editor, repeat]) => {
          if (repeat) setRepeat(repeat);
          setEditor(editor);
        },
        (error: unknown) => {
          setOpened(null);
          throw error;
        },
      );
    },
  });

  const mayRepeat = repeatable || stored.some(({ repeat }) => repeat !== undefined);
  useEffect(() => {
    if (mayRepeat) void loadRepeats().then(setRepeats);
  }, [mayRepeat]);

  const settle = (result: EventsChange<T>) => {
    landing.note(result.move);
    const event = events.find(({ id }) => id === result.question?.request.event);
    setQuestion(
      result.question && event ? { ...result.question, event: event.id, title: event.title } : null,
    );
    if (result.answer === "moved") setOwnEvents(result.events);
    return result.answer;
  };
  const late = useStableActions({
    changeRepeat: (
      { changeEvents }: LoadedRepeats,
      request: EventMoveRequest,
      details: ChangeDetails,
    ) => settle(changeEvents(stored, request, details, { timeZone }, onEventsChange)),
  });
  const change = (request: EventMoveRequest | undefined, details: ChangeDetails) => {
    if (!request || isPlainMove(stored, request))
      return settle(
        offerMove(
          stored,
          request && movePlain(stored, request, { timeZone }),
          details,
          onEventsChange,
        ),
      );
    if (Repeats) return late.changeRepeat(Repeats, request, details);
    void loadRepeats().then((loaded) => {
      setRepeats(loaded);
      late.changeRepeat(loaded, request, details);
    });
    return "asks";
  };

  return {
    t,
    locale,
    timeZone,
    clock: useMemo(() => ({ now, timeZone }), [now, timeZone]),
    events,
    date,
    view,
    format,
    canMove: (event: T) =>
      event.repeat === undefined && (typeof editable === "function" ? editable(event) : editable),
    canRepeat: (event: T) =>
      repeatable && (event.series === undefined || seriesOf(event) !== undefined),
    seriesOf,
    repeatsOf: (event: T) => (seriesOf(event) ? t("scheduler.repeats") : undefined),
    change,
    landed,
    lastMove: landing.last,
    shownId: (event: string | undefined) =>
      event === undefined || events.some(({ id }) => id === event)
        ? event
        : (landed()?.id ?? event),
    question,
    answerRef,
    Repeat,
    Repeats,
    Editor,
    opened,
    close: (event: string) => setOpened((last) => (last?.event === event ? null : last)),
    actions,
  };
}

export type Schedule<
  T extends ScheduledEvent,
  V extends SchedulerView = SchedulerView,
> = ReturnType<typeof useSchedule<T, V>>;

export type ScheduleActions = Schedule<ScheduledEvent>["actions"];

export interface SpanSource<
  T extends ScheduledEvent,
  V extends ShownSpans<T>,
  P extends SpanPlan<T, unknown, V> = SpanPlan<T, unknown, V>,
> {
  store: MovingStore;
  plan: P;
  events: readonly T[];
}

export const useShown = <T extends ScheduledEvent, V extends ShownSpans<T>>({
  store,
  plan,
  events,
}: SpanSource<T, V>): V =>
  plan.show(
    useMoving(store, ({ moving, from }) => (moving?.dropped && from !== events ? null : moving)),
  );

export const useShownValue = <
  T extends ScheduledEvent,
  V extends ShownSpans<T>,
  R extends string | number,
>(
  { store, plan, events }: SpanSource<T, V>,
  read: (shown: V) => R,
): R =>
  useMoving(store, ({ moving, from }) =>
    read(plan.show(moving?.dropped && from !== events ? null : moving)),
  );

export function useKeptFocus(options: KeptFocusOptions) {
  const actions = useStableActions({ ...options });
  const [kept] = useState(() => createKeptFocus(actions));
  return kept;
}

export function FollowFocus({
  store,
  shown,
  element,
  onPartsChange,
}: {
  store: MovingStore;
  shown: string;
  element: (part: string) => HTMLElement | undefined;
  onPartsChange: () => void;
}) {
  const held = useMoving(store, ({ moving }) =>
    moving?.by === "key" && !moving.dropped ? moving : null,
  );
  useLayoutEffect(() => {
    if (held) element(held.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [held, element]);
  useLayoutEffect(onPartsChange, [shown, onPartsChange]);
  return null;
}

export interface EventButtonProps {
  handle: TimeHandle;
  actions: ScheduleActions;
  part: string;
  event: string;
  title: string;
  tone: ScheduledEvent["tone"];
  label: string;
  time: string | undefined;
  isOpened: boolean;
  isShort: boolean;
  isResizable: boolean;
  startsBefore: boolean;
  endsAfter: boolean;
  repeats: string | undefined;
}

export function EventButton({
  handle,
  actions,
  part,
  event,
  title,
  tone = "neutral",
  label,
  time,
  isOpened,
  isShort,
  isResizable,
  startsBefore,
  endsAfter,
  repeats,
}: EventButtonProps) {
  return (
    <Part
      of={handle}
      slot="span"
      keyed={{ value: part }}
      as="button"
      type="button"
      className="culmen-scheduler__event"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={isOpened}
      data-short={isShort ? "" : undefined}
      data-tone={tone}
      data-starts-before={startsBefore ? "" : undefined}
      data-ends-after={endsAfter ? "" : undefined}
      onClick={({ currentTarget, nativeEvent }) => actions.open(event, currentTarget, nativeEvent)}
    >
      {isResizable && !startsBefore && (
        <span className="culmen-scheduler__edge" data-span-edge="start" />
      )}
      <span className="culmen-scheduler__title">
        {title}
        {repeats && (
          <Icon icon={repeatIcon} size="sm" className="culmen-scheduler__repeats" decorative />
        )}
      </span>
      {time && (
        <>
          {" "}
          <span className="culmen-scheduler__time">{time}</span>
        </>
      )}
      {isResizable && !endsAfter && (
        <span className="culmen-scheduler__edge" data-span-edge="end" />
      )}
    </Part>
  );
}

function Period({ children }: { children: string }) {
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  return (
    <div className="culmen-scheduler__period" aria-live="polite" ref={speaker}>
      {children}
    </div>
  );
}

interface ToolbarProps {
  view: SchedulerView;
  views: readonly SchedulerView[];
  date: string;
  days: readonly string[];
  now: string | undefined;
  timeZone: string;
  actions: ScheduleActions;
  children: ReactNode;
}

const KeptToolbar = memo(function ToolbarParts({
  view,
  views,
  date,
  days,
  now,
  timeZone,
  actions,
  children,
}: ToolbarProps) {
  const { t, locale } = useMessages(schedulerMessages);
  const goTo = (next: string, { nativeEvent }: MouseEvent) =>
    actions.setDate(next, pressChange(nativeEvent));
  return (
    <div className="culmen-scheduler__toolbar">
      <Period key={date === "" ? "waiting" : "shown"}>
        {date === "" ? "" : formatPeriod(view, date, days, locale)}
      </Period>
      <div className="culmen-scheduler__steps">
        <Button
          variant="outline"
          size="sm"
          onClick={(event) => goTo(todayOf({ now, timeZone }) ?? date, event)}
        >
          {t("scheduler.today")}
        </Button>
        <IconButton
          size="sm"
          icon={chevronLeftIcon}
          aria-label={t("scheduler.previous")}
          tooltip={false}
          onClick={(event) => goTo(stepDate(view, date, -1, days.length), event)}
        />
        <IconButton
          size="sm"
          icon={chevronRightIcon}
          aria-label={t("scheduler.next")}
          tooltip={false}
          onClick={(event) => goTo(stepDate(view, date, 1, days.length), event)}
        />
      </div>
      {(views.length > 1 || !views.includes(view)) && (
        <ToggleGroup
          className="culmen-scheduler__views"
          aria-label={t("scheduler.view")}
          value={[view]}
          onValueChange={(value, details) => {
            const next = value.find((entry) => entry !== view);
            if (next) actions.setView(next as SchedulerView, details);
            else details.cancel();
          }}
        >
          {views.map((entry) => (
            <Toggle key={entry} value={entry} variant="outline" size="sm">
              {t(`scheduler.${entry}`)}
            </Toggle>
          ))}
        </ToggleGroup>
      )}
      {children}
    </div>
  );
});

export function ScheduleToolbar(props: ToolbarProps) {
  return <KeptToolbar {...props} />;
}

export function ScheduleQuestion<T extends ScheduledEvent, V extends SchedulerView>({
  schedule: { t, events, question, answerRef, Repeats, change, landed, lastMove },
  when,
  target,
}: {
  schedule: Schedule<T, V>;
  when: (event: T) => string;
  target: (event: string) => HTMLElement | undefined;
}) {
  const latest = useStableActions({ when, target, landed });
  const focusFirst = useCallback(
    (element: HTMLButtonElement | null) => {
      answerRef.current = element;
      if (element) queueMicrotask(() => element.focus());
    },
    [answerRef],
  );
  if (!question || !Repeats) return null;
  const answer = (scope: RepeatScope | null, event: Event) => {
    const before = events.find(({ id }) => id === question.event);
    const details = createChange("press", {
      source: event instanceof globalThis.MouseEvent && event.detail > 0 ? "mouse" : "keyboard",
      event,
    });
    const result = change(scope ? { ...question.request, scope } : undefined, details);
    const move = lastMove();
    const moved = result === "moved" && move && before ? { ...before, ...move.to } : undefined;
    queueMicrotask(() => {
      const shown = (moved && latest.landed()) ?? moved ?? before;
      if (result === "asks" || !shown) return;
      const said = moved ? "scheduler.drop" : "scheduler.cancel";
      announce(t(said, { event: shown.title, when: latest.when(shown) }), {
        priority: "assertive",
      });
    });
    keepFocus(() => latest.target((moved && latest.landed()?.id) ?? question.event));
  };
  return (
    <Repeats.RepeatBar
      title={question.title}
      scopes={question.scopes}
      bindFirst={focusFirst}
      onAnswer={answer}
    />
  );
}

export function ScheduleDetails<T extends ScheduledEvent, V extends SchedulerView>({
  schedule: {
    Editor,
    Repeat,
    opened,
    close,
    events,
    format,
    timeZone,
    canMove,
    canRepeat,
    seriesOf,
    answerRef,
    change,
  },
  resources,
  resourceLabel,
  weekStartsOn,
  returnTo,
  onClose,
  children,
}: {
  schedule: Schedule<T, V>;
  resources?: readonly ScheduleResource[];
  resourceLabel?: string | undefined;
  weekStartsOn: Weekday;
  returnTo: (event: string) => HTMLElement | undefined;
  onClose: (cause: Event | undefined) => void;
  children: ScheduleProps<T>["children"];
}) {
  const event = opened && events.find(({ id }) => id === opened.event);
  if (!Editor || !event) return null;
  return (
    <Editor.SchedulerEditor
      key={event.id}
      event={event}
      when={format.when(event)}
      anchor={opened.anchor}
      returnTo={(anchor) => answerRef.current ?? (anchor.isConnected ? anchor : returnTo(event.id))}
      series={seriesOf(event)}
      RepeatField={canRepeat(event) ? Repeat?.RepeatField : undefined}
      weekStartsOn={weekStartsOn}
      timeZone={timeZone}
      isEditable={canMove(event)}
      resources={resources}
      resourceLabel={resourceLabel}
      onMove={(request, submitted) =>
        change(request, createChange("submit", { source: "keyboard", event: submitted }))
      }
      onClose={(cause) => {
        onClose(cause);
        close(event.id);
      }}
    >
      {(closeEditor) => children?.(event, { close: closeEditor })}
    </Editor.SchedulerEditor>
  );
}

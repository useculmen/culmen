import { Dynamic, type JSX } from "@solidjs/web";
import { createChange, schedulerMessages, type ChangeDetails } from "@culmen/core";
import {
  clockOf,
  formatEvents,
  formatPeriod,
  isPlainMove,
  landedEvent,
  movePlain,
  occurrencesIn,
  offerMove,
  pressChange,
  readTime,
  stepDate,
  type EventMove,
  type EventMoveRequest,
  type EventsChange,
  type RepeatQuestion,
  type RepeatScope,
  type ScheduleChangeDetails,
  type ScheduledEvent,
  type ScheduleResource,
  type SchedulerView,
  type ScheduleView,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  announce,
  createKeptFocus,
  keepFocus,
  type KeptFocusOptions,
} from "@culmen/core/engines/time-primitive";
import { chevronLeftIcon, chevronRightIcon, repeatIcon } from "@culmen/icons";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  merge,
  onSettled,
  Show,
  untrack,
  type Component,
} from "solid-js";
import { Button } from "./button/button.tsx";
import { Icon } from "./icon/icon.tsx";
import { IconButton } from "./icon-button/icon-button.tsx";
import { useMessages } from "./locale/locale.tsx";
import type { RepeatField } from "./repeat-field/repeat-field.tsx";
import type { SchedulerEditorProps } from "./scheduler/scheduler-editor.tsx";
import { ToggleGroup } from "./toggle-group/toggle-group.tsx";
import { Toggle } from "./toggle/toggle.tsx";
import { createSpeaker } from "./speaker.ts";
import { createTimeZone } from "./time-zone.ts";

export interface ScheduleProps<T extends ScheduledEvent, V extends SchedulerView = ScheduleView> {
  events?: readonly T[];
  defaultEvents?: readonly T[];
  onEventsChange?: (events: T[], details: ScheduleChangeDetails) => void;
  view?: V;
  defaultView?: V;
  onViewChange?: (view: V, details: ChangeDetails) => void;
  date?: string;
  defaultDate?: string;
  onDateChange?: (date: string, details: ChangeDetails) => void;
  views?: readonly V[];
  timeZone?: string;
  now?: string;
  editable?: boolean | ((event: T) => boolean);
  repeatable?: boolean;
  toolbar?: JSX.Element;
  onEventPress?: (event: T, details: ChangeDetails) => void;
  children?: (event: T, popover: { close: () => void }) => JSX.Element;
}

const loadRepeats = () => import("./schedule-repeats.tsx");

type LoadedRepeats = Awaited<ReturnType<typeof loadRepeats>>;

interface ShownQuestion extends RepeatQuestion {
  event: string;
  title: string;
}

export const sameFields = <T extends object>(one: T | undefined, other: T | undefined) =>
  one === other ||
  (one !== undefined &&
    other !== undefined &&
    (Object.keys(one) as (keyof T)[]).every((key) => one[key] === other[key]));

export const sameList = (one: readonly unknown[], other: readonly unknown[]) =>
  one.length === other.length && one.every((entry, index) => entry === other[index]);

export const createSchedule = <T extends ScheduledEvent, V extends SchedulerView>(
  props: ScheduleProps<T, V>,
  views: readonly V[],
  daysOf: (view: V, date: string) => readonly string[],
) => {
  const { t, locale } = useMessages(schedulerMessages);
  const timeZone = createTimeZone(() => props.timeZone);
  const zone = () => ({ timeZone: timeZone() });

  const [clock, setClock] = createSignal<number | undefined>(undefined);
  const now = () => (props.now === undefined ? clock() : readTime(props.now, zone()));
  const today = createMemo(() => {
    const time = now();
    return time === undefined ? undefined : clockOf(time, zone()).date;
  });
  const [ownDate, setOwnDate] = createSignal<string | undefined>(untrack(() => props.defaultDate));
  const firstDate = createMemo(() => {
    const time = untrack(() => (props.now === undefined ? undefined : readTime(props.now, zone())));
    return clockOf(time ?? Date.now(), zone()).date;
  });
  const [ownView, setOwnView] = createSignal<SchedulerView>(
    untrack(() => props.defaultView ?? "week"),
  );
  const [ownEvents, setOwnEvents] = createSignal<readonly T[]>(
    untrack(() => props.defaultEvents ?? []),
  );
  const stored = () => props.events ?? ownEvents();
  onSettled(() => {
    if (props.now !== undefined) return;
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(timer);
  });

  const date = () => props.date ?? ownDate() ?? firstDate();
  const view = () => props.view ?? (ownView() as V);
  const range = createMemo(
    () => {
      const days = daysOf(view(), date());
      return { start: days[0] ?? "", end: days.at(-1) ?? "" };
    },
    { equals: sameFields },
  );
  const events = createMemo(() => occurrencesIn(stored(), range(), zone()));

  const [opened, setOpened] = createSignal<string | null>(null);
  const [anchor, setAnchor] = createSignal<HTMLElement | undefined>(undefined);
  const [Editor, setEditor] = createSignal<Component<SchedulerEditorProps> | null>(null);
  const [Repeat, setRepeat] = createSignal<typeof RepeatField | null>(null);
  const [Repeats, setRepeats] = createSignal<LoadedRepeats | null>(null);
  const [question, setQuestion] = createSignal<ShownQuestion | null>(null);
  let firstAnswer: HTMLButtonElement | undefined;

  let last: EventMove | undefined;
  const byId = createMemo(() => new Map(events().map((event) => [event.id, event])));
  const storedById = createMemo(() => new Map(stored().map((event) => [event.id, event])));
  const seriesOf = (event: T) => {
    if (event.repeat !== undefined) return event;
    return event.series === undefined || storedById().has(event.id)
      ? undefined
      : storedById().get(event.series);
  };
  const landed = () => last && landedEvent(events(), last, zone());
  const format = createMemo(() => formatEvents({ ...zone(), locale: locale() }));

  const canMove = (event: T) =>
    event.repeat === undefined &&
    (typeof props.editable === "function" ? props.editable(event) : (props.editable ?? true));
  const mayRepeat = createMemo(
    () => props.repeatable === true || stored().some(({ repeat }) => repeat !== undefined),
  );
  createEffect(mayRepeat, (needed) => {
    if (needed) void loadRepeats().then(setRepeats);
  });

  const settle = (result: EventsChange<T>) => {
    last = result.move;
    const event = result.question && byId().get(result.question.request.event);
    setQuestion(
      result.question && event ? { ...result.question, event: event.id, title: event.title } : null,
    );
    if (result.answer === "moved") setOwnEvents(result.events);
    return result.answer;
  };
  const changeRepeat = (
    { changeEvents }: LoadedRepeats,
    request: EventMoveRequest,
    details: ChangeDetails,
  ) => settle(changeEvents(stored(), request, details, zone(), props.onEventsChange));
  const change = (request: EventMoveRequest | undefined, details: ChangeDetails) => {
    if (!request || isPlainMove(stored(), request))
      return settle(
        offerMove(
          stored(),
          request && movePlain(stored(), request, zone()),
          details,
          props.onEventsChange,
        ),
      );
    const loaded = untrack(Repeats);
    if (loaded) return changeRepeat(loaded, request, details);
    void loadRepeats().then((late) => {
      setRepeats(late);
      changeRepeat(late, request, details);
    });
    return "asks";
  };

  return {
    timeZone,
    zone,
    now,
    today,
    events,
    date,
    view,
    views: () => props.views ?? views,
    byId,
    format,
    seriesOf,
    canMove,
    canRepeat: (event: T) =>
      props.repeatable === true && (event.series === undefined || seriesOf(event) !== undefined),
    change,
    landed,
    shownId: (event: string | undefined) =>
      event === undefined || byId().has(event) ? event : (landed()?.id ?? event),
    question,
    firstAnswer: () => (question() ? firstAnswer : undefined),
    bindFirstAnswer: (element: HTMLButtonElement) => {
      firstAnswer = element;
      queueMicrotask(() => element.focus());
    },
    answer: (
      scope: RepeatScope | null,
      event: Event,
      when: (event: T) => string,
      target: (event: string) => HTMLElement | undefined,
    ) => {
      const asked = question();
      if (!asked) return;
      const before = byId().get(asked.event);
      setQuestion(null);
      const answer =
        scope &&
        change(
          { ...asked.request, scope },
          createChange("press", {
            source: event instanceof MouseEvent && event.detail > 0 ? "mouse" : "keyboard",
            event,
          }),
        );
      const moved = answer === "moved" && last && before ? { ...before, ...last.to } : undefined;
      queueMicrotask(() => {
        const shown = untrack(() => (moved && landed()) ?? moved ?? before);
        if (answer === "asks" || !shown) return;
        announce(
          t(moved ? "scheduler.drop" : "scheduler.cancel", {
            event: shown.title,
            when: when(shown),
          }),
          { priority: "assertive" },
        );
      });
      keepFocus(() => untrack(() => target((moved && landed()?.id) ?? asked.event)));
    },
    setDate: (next: string, details: ChangeDetails) => {
      props.onDateChange?.(next, details);
      if (!details.canceled) setOwnDate(next);
    },
    setView: (next: V, details: ChangeDetails) => {
      props.onViewChange?.(next, details);
      if (!details.canceled) setOwnView(() => next);
    },
    opened,
    setOpened,
    anchor,
    Editor,
    Repeat,
    Repeats,
    open: (event: string, from: HTMLElement, pressed: MouseEvent) => {
      const details = pressChange(pressed);
      props.onEventPress?.(byId().get(event)!, details);
      if (details.canceled) return;
      setAnchor(from);
      setOpened(event);
      const needsRepeat = props.repeatable === true && !untrack(Repeat);
      if (untrack(Editor) && !needsRepeat) return;
      void Promise.all([
        import("./scheduler/scheduler-editor.tsx"),
        needsRepeat ? import("./repeat-field/repeat-field.tsx") : undefined,
      ]).then(
        ([{ SchedulerEditor }, repeat]) => {
          if (repeat) setRepeat(() => repeat.RepeatField);
          setEditor(() => SchedulerEditor);
        },
        (error: unknown) => {
          setOpened(null);
          throw error;
        },
      );
    },
  };
};

export type Schedule<T extends ScheduledEvent, V extends SchedulerView> = ReturnType<
  typeof createSchedule<T, V>
>;

export const useKeptFocus = (ids: () => unknown, options: KeptFocusOptions) => {
  const kept = createKeptFocus(options);
  createEffect(ids, kept.restore);
  return kept;
};

export function EventButton(props: {
  handle: JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  event: ScheduledEvent;
  label: string | undefined;
  time: string | undefined;
  opened: boolean;
  short: boolean;
  startsBefore: boolean | undefined;
  endsAfter: boolean | undefined;
  resizable: boolean;
  repeats: boolean;
  onOpen: (target: HTMLElement, pressed: MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      {...props.handle}
      aria-label={props.label}
      aria-haspopup="dialog"
      aria-expanded={props.opened ? "true" : "false"}
      data-short={props.short ? "" : undefined}
      data-tone={props.event.tone ?? "neutral"}
      data-starts-before={props.startsBefore ? "" : undefined}
      data-ends-after={props.endsAfter ? "" : undefined}
      onClick={(pressed) => props.onOpen(pressed.currentTarget, pressed)}
    >
      <Show when={props.resizable && !props.startsBefore}>
        <span class="culmen-scheduler__edge" data-span-edge="start" />
      </Show>
      <span class="culmen-scheduler__title">
        {props.event.title}
        <Show when={props.repeats}>
          <Icon icon={repeatIcon} size="sm" class="culmen-scheduler__repeats" decorative />
        </Show>
      </span>
      <Show when={props.time}>
        {(time) => (
          <>
            {" "}
            <span class="culmen-scheduler__time">{time()}</span>
          </>
        )}
      </Show>
      <Show when={props.resizable && !props.endsAfter}>
        <span class="culmen-scheduler__edge" data-span-edge="end" />
      </Show>
    </button>
  );
}

export function ScheduleToolbar<T extends ScheduledEvent, V extends SchedulerView>(props: {
  schedule: Schedule<T, V>;
  days: readonly string[];
  children: JSX.Element;
}) {
  const { t, locale } = useMessages(schedulerMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const date = () => props.schedule.date();
  const view = () => props.schedule.view();
  const goTo = (next: string, event: MouseEvent) =>
    props.schedule.setDate(next, pressChange(event));
  return (
    <div class="culmen-scheduler__toolbar">
      <div class="culmen-scheduler__period" aria-live="polite" ref={speaker}>
        {formatPeriod(view(), date(), props.days, locale())}
      </div>
      <div class="culmen-scheduler__steps">
        <Button
          variant="outline"
          size="sm"
          onClick={(event) => goTo(props.schedule.today() ?? date(), event)}
        >
          {t("scheduler.today")}
        </Button>
        <IconButton
          size="sm"
          icon={chevronLeftIcon}
          aria-label={t("scheduler.previous")}
          tooltip={false}
          onClick={(event) => goTo(stepDate(view(), date(), -1, props.days.length), event)}
        />
        <IconButton
          size="sm"
          icon={chevronRightIcon}
          aria-label={t("scheduler.next")}
          tooltip={false}
          onClick={(event) => goTo(stepDate(view(), date(), 1, props.days.length), event)}
        />
      </div>
      <Show when={props.schedule.views().length > 1 || !props.schedule.views().includes(view())}>
        <ToggleGroup
          class="culmen-scheduler__views"
          aria-label={t("scheduler.view")}
          value={[view()]}
          onValueChange={(value, details) => {
            const next = value.find((entry) => entry !== view());
            if (next) props.schedule.setView(next as V, details);
            else details.cancel();
          }}
        >
          <For each={props.schedule.views()}>
            {(entry) => (
              <Toggle value={entry} variant="outline" size="sm">
                {t(`scheduler.${entry as SchedulerView}`)}
              </Toggle>
            )}
          </For>
        </ToggleGroup>
      </Show>
      {props.children}
    </div>
  );
}

export function ScheduleQuestion<T extends ScheduledEvent, V extends SchedulerView>(props: {
  schedule: Schedule<T, V>;
  when: (event: T) => string;
  target: (event: string) => HTMLElement | undefined;
}) {
  const bar = createMemo(() => {
    const question = props.schedule.question();
    const loaded = props.schedule.Repeats();
    return question && loaded ? { question, RepeatBar: loaded.RepeatBar } : undefined;
  });
  return (
    <Show when={bar()} keyed>
      {({ question, RepeatBar }) => (
        <RepeatBar
          title={question.title}
          scopes={question.scopes}
          bindFirst={props.schedule.bindFirstAnswer}
          onAnswer={(scope, event) => props.schedule.answer(scope, event, props.when, props.target)}
        />
      )}
    </Show>
  );
}

export function ScheduleDetails<T extends ScheduledEvent, V extends SchedulerView>(props: {
  schedule: Schedule<T, V>;
  resources?: readonly ScheduleResource[];
  resourceLabel?: string;
  weekStartsOn: Weekday;
  returnTo: (event: string) => HTMLElement | undefined;
  onClose?: (cause: Event | undefined) => void;
  children: ScheduleProps<T>["children"];
}) {
  const content = (event: () => T, close: () => void) => {
    const current = merge(event) as T;
    return props.children?.(current, { close });
  };
  return (
    <Show when={props.schedule.Editor()}>
      {(Loaded) => (
        <Show when={props.schedule.opened()} keyed>
          {(opened) => (
            <Show when={props.schedule.byId().get(opened)}>
              {(event) => (
                <Dynamic
                  component={Loaded()}
                  event={event()}
                  when={props.schedule.format().when(event())}
                  anchor={props.schedule.anchor()!}
                  returnTo={(anchor: HTMLElement) =>
                    props.schedule.firstAnswer() ??
                    (anchor.isConnected ? anchor : props.returnTo(opened))
                  }
                  series={props.schedule.seriesOf(event())}
                  RepeatField={
                    props.schedule.canRepeat(event()) ? props.schedule.Repeat() : undefined
                  }
                  weekStartsOn={props.weekStartsOn}
                  timeZone={props.schedule.timeZone()}
                  editable={props.schedule.canMove(event())}
                  resources={props.resources}
                  resourceLabel={props.resourceLabel}
                  onMove={(request: EventMoveRequest, submitted: Event) =>
                    props.schedule.change(
                      request,
                      createChange("submit", { source: "keyboard", event: submitted }),
                    )
                  }
                  onClose={(cause: Event | undefined) => {
                    props.onClose?.(cause);
                    if (props.schedule.opened() === opened) props.schedule.setOpened(null);
                  }}
                >
                  {(close: () => void) => content(event, close)}
                </Dynamic>
              )}
            </Show>
          )}
        </Show>
      )}
    </Show>
  );
}

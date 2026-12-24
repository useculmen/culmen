import { Dynamic, isServer, type JSX } from "@solidjs/web";
import { attributeChange, createChange, schedulerMessages, type ChangeDetails } from "@culmen/core";
import {
  clockOf,
  formatEvents,
  formatPeriod,
  moveEvent,
  readTime,
  scheduleViews,
  stepDate,
  type EventMove,
  type EventMoveRequest,
  type ScheduleChangeDetails,
  type ScheduledEvent,
  type ScheduleResource,
  type ScheduleView,
} from "@culmen/core/engines/time";
import { keepFocus } from "@culmen/core/engines/time-primitive";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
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
import { sharedConfig } from "solid-js/internal";
import { IconButton } from "./icon-button/icon-button.tsx";
import { useMessages } from "./locale/locale.tsx";
import type { SchedulerEditorProps } from "./scheduler/scheduler-editor.tsx";
import { ToggleGroup } from "./toggle-group/toggle-group.tsx";
import { Toggle } from "./toggle/toggle.tsx";
import { createSpeaker } from "./speaker.ts";

export interface ScheduleProps<T extends ScheduledEvent> {
  events?: readonly T[];
  defaultEvents?: readonly T[];
  onEventsChange?: (events: T[], details: ScheduleChangeDetails) => void;
  view?: ScheduleView;
  defaultView?: ScheduleView;
  onViewChange?: (view: ScheduleView, details: ChangeDetails) => void;
  date?: string;
  defaultDate?: string;
  onDateChange?: (date: string, details: ChangeDetails) => void;
  views?: readonly ScheduleView[];
  timeZone?: string;
  now?: string;
  editable?: boolean | ((event: T) => boolean);
  toolbar?: JSX.Element;
  onEventPress?: (event: T, details: ChangeDetails) => void;
  children?: (event: T, popover: { close: () => void }) => JSX.Element;
}

export const sameFields = <T extends object>(one: T | undefined, other: T | undefined) =>
  one === other ||
  (one !== undefined &&
    other !== undefined &&
    (Object.keys(one) as (keyof T)[]).every((key) => one[key] === other[key]));

export const sameList = (one: readonly unknown[], other: readonly unknown[]) =>
  one.length === other.length && one.every((entry, index) => entry === other[index]);

export const press = (event: MouseEvent) =>
  createChange("press", { source: event.detail === 0 ? "keyboard" : "mouse", event });

export const createSchedule = <T extends ScheduledEvent>(props: ScheduleProps<T>) => {
  const { locale } = useMessages(schedulerMessages);
const localZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone;

  const [ownZone, setOwnZone] = createSignal(
    sharedConfig.hydrating || isServer ? "UTC" : localZone(),
  );
  const timeZone = () => props.timeZone ?? ownZone();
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
  const [ownView, setOwnView] = createSignal<ScheduleView>(
    untrack(() => props.defaultView ?? "week"),
  );
  const [ownEvents, setOwnEvents] = createSignal<readonly T[]>(
    untrack(() => props.defaultEvents ?? []),
  );
  const events = () => props.events ?? ownEvents();
  onSettled(() => {
    if (props.now !== undefined) return;
    setClock(Date.now());
    setOwnZone(localZone());
    const timer = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(timer);
  });

  const [opened, setOpened] = createSignal<string | null>(null);
  const [anchor, setAnchor] = createSignal<HTMLElement | undefined>(undefined);
  const [Editor, setEditor] = createSignal<Component<SchedulerEditorProps> | null>(null);

  const byId = createMemo(() => new Map(events().map((event) => [event.id, event])));
  let last: EventMove | undefined;
  const format = createMemo(() => formatEvents({ ...zone(), locale: locale() }));

  return {
    timeZone,
    zone,
    now,
    today,
    events,
    date: () => props.date ?? ownDate() ?? firstDate(),
    view: () => props.view ?? ownView(),
    views: () => props.views ?? scheduleViews,
    byId,
    format,
    canMove: (event: T) =>
      typeof props.editable === "function" ? props.editable(event) : (props.editable ?? true),
    change: <D extends ChangeDetails>(
      request: EventMoveRequest | undefined,
      details: D,
    ): "moved" | "same" | "refused" | "asks" => {
      const result = request && moveEvent(events(), request, zone());
      if (!result) return "same";
      last = result?.move;
      let asks = false;
      const ask = () => {
        asks = true;
        details.cancel();
      };
      const attributed = Object.defineProperties(attributeChange(details), {
        move: { value: result.move, enumerable: true },
        ask: { value: ask },
      }) as D & ScheduleChangeDetails;
      props.onEventsChange?.(result.events, attributed);
      if (details.canceled) return asks ? "asks" : "refused";
      setOwnEvents(result.events);
      return "moved";
    },
    setDate: (next: string, details: ChangeDetails) => {
    landed: () => {
      const event = last && byId().get(last.event);
      return event &&
        last &&
        (event.start !== last.from.start ||
          event.end !== last.from.end ||
          event.resource !== last.from.resource)
        ? event
        : undefined;
    },
      props.onDateChange?.(next, details);
      if (!details.canceled) setOwnDate(next);
    },
    setView: (next: ScheduleView, details: ChangeDetails) => {
      props.onViewChange?.(next, details);
      if (!details.canceled) setOwnView(next);
    },
    opened,
    setOpened,
    anchor,
    Editor,
    open: (event: string, from: HTMLElement, pressed: MouseEvent) => {
      const details = press(pressed);
      props.onEventPress?.(byId().get(event)!, details);
      if (details.canceled) return;
      setAnchor(from);
      setOpened(event);
      if (untrack(Editor)) return;
      void import("./scheduler/scheduler-editor.tsx").then(
        ({ SchedulerEditor }) => setEditor(() => SchedulerEditor),
        (error: unknown) => {
          setOpened(null);
          throw error;
        },
      );
    },
  };
};

export type Schedule<T extends ScheduledEvent> = ReturnType<typeof createSchedule<T>>;

export const createKeptFocus = (options: {
  ids: () => unknown;
  element: (part: string) => HTMLElement | undefined;
  eventOf: (part: string) => string | undefined;
  target: (event: string | undefined) => HTMLElement | undefined;
}) => {
  let last: { part: string; event: string | undefined } | undefined;
  createEffect(
    () => options.ids(),
    () => {
      if (!last || options.element(last.part)?.isConnected) return;
      const { event } = last;
      last = undefined;
      keepFocus(() => options.target(event));
    },
  );
  return {
    noteFocus: ({ target }: FocusEvent) => {
      const part =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-span-id]")?.dataset["spanId"]
          : undefined;
      last = part === undefined ? undefined : { part, event: options.eventOf(part) };
    },
    noteBlur: ({ target }: FocusEvent) =>
      queueMicrotask(() => {
        if (target instanceof Element && target.isConnected) last = undefined;
      }),
  };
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
      <span class="culmen-scheduler__title">{props.event.title}</span>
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

export function ScheduleToolbar<T extends ScheduledEvent>(props: {
  schedule: Schedule<T>;
  days: readonly string[];
  children: JSX.Element;
}) {
  const { t, locale } = useMessages(schedulerMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const date = () => props.schedule.date();
  const view = () => props.schedule.view();
  const goTo = (next: string, event: MouseEvent) => props.schedule.setDate(next, press(event));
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
          onClick={(event) => goTo(stepDate(view(), date(), -1), event)}
        />
        <IconButton
          size="sm"
          icon={chevronRightIcon}
          aria-label={t("scheduler.next")}
          tooltip={false}
          onClick={(event) => goTo(stepDate(view(), date(), 1), event)}
        />
      </div>
      <Show when={props.schedule.views().length > 1 || !props.schedule.views().includes(view())}>
        <ToggleGroup
          class="culmen-scheduler__views"
          aria-label={t("scheduler.view")}
          value={[view()]}
          onValueChange={(value, details) => {
            const next = value.find((entry) => entry !== view());
            if (next) props.schedule.setView(next as ScheduleView, details);
            else details.cancel();
          }}
        >
          <For each={props.schedule.views()}>
            {(entry) => (
              <Toggle value={entry} variant="outline" size="sm">
                {t(`scheduler.${entry}`)}
              </Toggle>
            )}
          </For>
        </ToggleGroup>
      </Show>
      {props.children}
    </div>
  );
}

export function ScheduleDetails<T extends ScheduledEvent>(props: {
  schedule: Schedule<T>;
  resources?: readonly ScheduleResource[];
  resourceLabel?: string;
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
                  returnTo={() => props.returnTo(opened)}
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

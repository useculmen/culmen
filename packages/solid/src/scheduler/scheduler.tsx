import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
  type Component,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { attributeChange, createChange, schedulerMessages, type ChangeDetails } from "@culmen/core";
import {
  clockOf,
  dayMinutes,
  formatEvents,
  formatPeriod,
  layoutSchedule,
  moveEvent,
  readTime,
  scheduleViews,
  shownWeeks,
  stepDate,
  timeAtMinute,
  shiftEvent,
  type EventMoveRequest,
  type ScheduleChangeDetails,
  type ScheduledEvent,
  type ScheduleView,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  announce,
  arrangeSchedule,
  keepFocus,
  moreId,
  timePrimitive,
  trackKey,
  type ScheduleArrangement,
  type SpanShift,
} from "@culmen/core/engines/time-primitive";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createMoving } from "../moving.ts";
import type { SchedulerEditorProps } from "./scheduler-editor.tsx";

export type { ScheduleChangeDetails, ScheduledEvent, ScheduleView };

export interface SchedulerSlot {
  start: string;
  end: string;
}

export interface SchedulerProps<T extends ScheduledEvent> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
> {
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
  weekStartsOn?: Weekday;
  startHour?: number;
  now?: string;
  editable?: boolean | ((event: T) => boolean);
  onSlotSelect?: (slot: SchedulerSlot, details: ChangeDetails) => void;
  toolbar?: JSX.Element;
  children?: (event: T) => JSX.Element;
}

const sameFields = <T extends object>(one: T | undefined, other: T | undefined) =>
  one === other ||
  (one !== undefined &&
    other !== undefined &&
    (Object.keys(one) as (keyof T)[]).every((key) => one[key] === other[key]));

const sameList = (one: readonly unknown[], other: readonly unknown[]) =>
  one.length === other.length && one.every((entry, index) => entry === other[index]);

type Layer = "bars" | "timed";

const press = (event: MouseEvent) =>
  createChange("press", { source: event.detail === 0 ? "keyboard" : "mouse", event });

const step = 15;
const mostLanes = 3;
const shortest = 30;

export function Scheduler<T extends ScheduledEvent>(props: SchedulerProps<T>) {
  const { t, locale } = useMessages(schedulerMessages);
  const merged = merge(
    {
      views: scheduleViews as readonly ScheduleView[],
      timeZone: "UTC",
      weekStartsOn: 1 as Weekday,
      startHour: 8,
      editable: true,
    },
    props,
  );
  const rest = omit(
    merged,
    "events",
    "defaultEvents",
    "onEventsChange",
    "view",
    "defaultView",
    "onViewChange",
    "date",
    "defaultDate",
    "onDateChange",
    "views",
    "timeZone",
    "weekStartsOn",
    "startHour",
    "now",
    "editable",
    "onSlotSelect",
    "toolbar",
    "children",
    "class",
  );
  const id = createUniqueId();
  const zone = () => ({ timeZone: merged.timeZone });

  const [clock, setClock] = createSignal<number | undefined>(undefined);
  const now = () => (props.now === undefined ? clock() : readTime(props.now, zone()));
  const today = createMemo(() => {
    const time = now();
    return time === undefined ? undefined : clockOf(time, zone()).date;
  });
  const [ownDate, setOwnDate] = createSignal(
    untrack(
      () =>
        props.defaultDate ??
        clockOf(readTime(props.now ?? Date.now(), zone()) ?? Date.now(), zone()).date,
    ),
  );
  const [ownView, setOwnView] = createSignal<ScheduleView>(
    untrack(() => props.defaultView ?? "week"),
  );
  const [ownEvents, setOwnEvents] = createSignal<readonly T[]>(
    untrack(() => props.defaultEvents ?? []),
  );
  const date = () => props.date ?? ownDate();
  const view = () => props.view ?? ownView();
  const events = () => props.events ?? ownEvents();
  const byId = createMemo(() => new Map(events().map((event) => [event.id, event])));
  const canMove = (event: T) =>
    typeof merged.editable === "function" ? merged.editable(event) : merged.editable;

  const layoutOptions = () => ({ ...zone(), bars: view() === "month" });
  const weeks = createMemo(() => shownWeeks(view(), date(), merged.weekStartsOn));
  const dates = createMemo(() => weeks().flat());
  const layout = createMemo(() => layoutSchedule(events(), weeks(), layoutOptions()));
  const parts = createMemo(
    () => new Map([...layout().bars, ...layout().timed].map((part) => [part.id, part])),
  );
  const format = createMemo(() => formatEvents({ ...zone(), locale: locale() }));

  const partEvent = (part: string) => byId().get(parts().get(part)?.event ?? "");
  const layerOf = (part: string): Layer | undefined =>
    layout().timed.some(({ id: timed }) => timed === part)
      ? "timed"
      : parts().has(part)
        ? "bars"
        : undefined;

  const requestShift = (part: string, { across, start, end }: SpanShift) => {
    const event = partEvent(part);
    if (!event) return undefined;
    const timed = layerOf(part) === "timed";
    const over = across * (timed ? dayMinutes : (weeks()[0]?.length ?? 1));
    return shiftEvent(
      event,
      { start: start + over, end: end + over },
      timed ? "minute" : "day",
      zone(),
    );
  };
  const shiftedTo = (part: string, shift: SpanShift): T | undefined => {
    const event = partEvent(part);
    const request = event && requestShift(part, shift);
    return request && (moveEvent([event], request, zone())?.events[0] ?? event);
  };

  type Answer = "moved" | "same" | "refused";
  const change = <D extends ChangeDetails>(
    request: EventMoveRequest | undefined,
    details: D,
  ): Answer => {
    const result = request && moveEvent(events(), request, zone());
    if (!result) return "same";
    const attributed = Object.defineProperty(attributeChange(details), "move", {
      value: result.move,
      enumerable: true,
    }) as D & ScheduleChangeDetails;
    props.onEventsChange?.(result.events, attributed);
    if (details.canceled) return "refused";
    setOwnEvents(result.events);
    return "moved";
  };

  const [opened, setOpened] = createSignal<string | null>(null);
  let pressedAt = 0;
  let closedAt: number | undefined;
  const schedule = usePrimitive(timePrimitive, () => ({
    layers: {
      bars: {
        axis: "x",
        tracks: weeks().map((week) => week[0]!),
        length: weeks()[0]?.length ?? 1,
        step: 1,
      },
      timed: { axis: "y", tracks: dates(), length: dayMinutes, step },
    } as const,
    settled: events(),
    layerOf,
    fit: (part, shift, from, by): SpanShift | undefined => {
      const event = partEvent(part);
      if (!event || !canMove(event)) return undefined;
      const resizes = shift.start === from.start && shift.end !== from.end;
      if (by === "key" && resizes && layerOf(part) === "bars" && event.start.includes("T")) {
        announce(t("scheduler.sameLength", { event: event.title }), { priority: "assertive" });
        return undefined;
      }
      const moved = shiftedTo(part, shift);
      const layer = layerOf(part);
      return moved !== undefined &&
        layer !== undefined &&
        layoutSchedule([moved], weeks(), layoutOptions())[layer].length > 0
        ? shift
        : undefined;
    },
    shift: (part, shift, details): boolean =>
      change(requestShift(part, shift), details) === "moved",
    draw:
      props.onSlotSelect && opened() === null
        ? ({ layer, track, start, end }, details) => {
            if (closedAt === pressedAt) return;
            const from = dates().indexOf(track);
            props.onSlotSelect?.(
              layer === "timed"
                ? { start: timeAtMinute(track, start), end: timeAtMinute(track, end) }
                : { start: dates()[from + start]!, end: dates()[from + end - 1]! },
              details,
            );
          }
        : undefined,
    beside: (part, key): string | undefined => untrack(arrangement).beside(part, key),
    message: (type, part, shift) => {
      const event = shiftedTo(part, shift);
      return event
        ? t(`scheduler.${type}`, { event: event.title, when: format().when(event) })
        : "";
    },
  }));
  const { slot: useSlot, api } = schedule;
  const { held, moving: movingPart, drawn } = createMoving(schedule.instance, events);
  const moving = createMemo(() => {
    const current = movingPart();
    if (!current) return undefined;
    const event = shiftedTo(current.id, current.shift);
    return event && { part: current.id, event };
  });
  const shownLayout = createMemo(() => {
    const base = layout();
    const current = moving();
    if (!current) return base;
    const moved = layoutSchedule([current.event], weeks(), layoutOptions());
    const place = (layer: Layer) => {
      const next = moved[layer];
      const last = next.at(-1);
      const kept =
        last && next.every((part) => part.id !== current.part)
          ? [...next.slice(0, -1), { ...last, id: current.part }]
          : next;
      const at = base[layer].findIndex((part) => part.event === current.event.id);
      const others = base[layer].filter((part) => part.event !== current.event.id);
      return at < 0 ? [...others, ...kept] : others.toSpliced(at, 0, ...kept);
    };
    return { bars: place("bars"), timed: place("timed") };
  });
  const shownById = createMemo(
    () => new Map([...shownLayout().bars, ...shownLayout().timed].map((part) => [part.id, part])),
  );
  const arrangement = createMemo((): ScheduleArrangement =>
    arrangeSchedule(shownLayout(), {
      weeks: weeks(),
      minutes: dayMinutes,
      shortest,
      ...(view() !== "day" && { mostLanes }),
      always: moving()?.part,
    }),
  );
  const shownParts = (layer: Layer) => shownLayout()[layer];
  const ids = (layer: Layer) =>
    createMemo(
      () =>
        shownParts(layer)
          .map((part) => part.id)
          .filter((part) => arrangement()[layer].has(part)),
      { equals: sameList },
    );
  const barIds = ids("bars");
  const timedIds = ids("timed");
  const moreDates = createMemo(() => [...arrangement().more.keys()], { equals: sameList });

  const setDate = (next: string, details: ChangeDetails) => {
    props.onDateChange?.(next, details);
    if (!details.canceled) setOwnDate(next);
  };
  const setView = (next: ScheduleView, details: ChangeDetails) => {
    props.onViewChange?.(next, details);
    if (!details.canceled) setOwnView(next);
  };
  const [anchor, setAnchor] = createSignal<HTMLElement | undefined>(undefined);
  const [Editor, setEditor] = createSignal<Component<SchedulerEditorProps> | null>(null);
  let lastOpened: string | undefined;
  const open = (event: string, from: HTMLElement) => {
    lastOpened = event;
    setAnchor(from);
    setOpened(event);
    if (untrack(Editor)) return;
    void import("./scheduler-editor.tsx").then(
      ({ SchedulerEditor }) => setEditor(() => SchedulerEditor),
      (error: unknown) => {
        setOpened(null);
        throw error;
      },
    );
  };

  let root: HTMLDivElement | undefined;
  let viewport: HTMLDivElement | undefined;
  createEffect(
    () => view() !== "month",
    (timed) => {
      const times = viewport?.querySelector<HTMLElement>(".culmen-scheduler__times");
      if (timed && times) viewport!.scrollTop = times.offsetHeight * (merged.startHour / 24);
    },
  );
  createEffect(
    () => held(),
    (current) => {
      if (current?.by === "key" && !current.dropped)
        api.element(current.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
  );

  let lastFocused: { part: string; event: string | undefined } | undefined;
  const focusTarget = (event: string | undefined) =>
    untrack(() => {
      const { bars, timed, more } = arrangement();
      const shown = [...bars.keys(), ...timed.keys()];
      const own = shown.find((part) => shownById().get(part)?.event === event);
      const hidden = layout().bars.find((part) => part.event === event);
      const day = hidden && dates()[dates().indexOf(hidden.track) + hidden.start];
      const part = own ?? (day !== undefined && more.has(day) ? moreId(day) : shown[0]);
      return (
        (part === undefined ? undefined : api.element(part)) ??
        root?.querySelector<HTMLElement>(".culmen-scheduler__steps button") ??
        undefined
      );
    });
  createEffect(
    () => [barIds(), timedIds(), moreDates()],
    () => {
      if (!lastFocused || api.element(lastFocused.part)?.isConnected) return;
      const { event } = lastFocused;
      lastFocused = undefined;
      keepFocus(() => focusTarget(event));
    },
  );
  const noteFocus = (event: FocusEvent) => {
    const part =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-span-id]")?.dataset["spanId"]
        : undefined;
    lastFocused =
      part === undefined ? undefined : { part, event: untrack(shownById).get(part)?.event };
  };
  const noteBlur = ({ target }: FocusEvent) =>
    queueMicrotask(() => {
      if (target instanceof Element && target.isConnected) lastFocused = undefined;
    });
  onSettled(() => {
    if (props.now !== undefined) return;
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(timer);
  });

  const Item = (item: { part: string; layer: Layer }) => {
    const part = createMemo(() => shownById().get(item.part), { equals: sameFields });
    const event = createMemo(() => {
      const shown = part()?.event;
      const current = moving()?.event;
      return current && current.id === shown ? current : byId().get(shown ?? "");
    });
    const place = createMemo(() => arrangement()[item.layer].get(item.part), {
      equals: sameFields,
    });
    const handle = useSlot("span", () => ({ value: item.part }), {
      class: "culmen-scheduler__event",
      get "aria-describedby"() {
        return event() && canMove(event()!) ? `${id}-hint` : undefined;
      },
    });
    const time = () => event() && format().clock(event()!, item.layer === "timed");
    const label = () => {
      const shown = event();
      if (!shown) return undefined;
      const when = item.layer === "timed" ? format().day(shown) : format().when(shown);
      return `${[shown.title, time()].filter(Boolean).join(" ")}, ${when}`;
    };
    const resizable = (edge: "start" | "end") => {
      const shown = part();
      const current = event();
      return (
        shown !== undefined &&
        current !== undefined &&
        canMove(current) &&
        !(edge === "start" ? shown.startsBefore : shown.endsAfter) &&
        (item.layer === "timed" || !current.start.includes("T"))
      );
    };
    return (
      <Show when={event()}>
        {(shown) => (
          <li
            class="culmen-scheduler__item"
            style={{
              "--track": place()?.track,
              "--start": place()?.start,
              "--size": place()?.size,
              "--lane": place()?.lane,
              "--lanes": place()?.lanes,
            }}
          >
            <button
              type="button"
              {...handle}
              aria-label={label()}
              aria-haspopup="dialog"
              aria-expanded={opened() === shown().id ? "true" : "false"}
              data-short={(place()?.size ?? 1) * dayMinutes <= shortest ? "" : undefined}
              data-tone={shown().tone ?? "neutral"}
              data-starts-before={part()?.startsBefore ? "" : undefined}
              data-ends-after={part()?.endsAfter ? "" : undefined}
              onClick={(pressed) => open(shown().id, pressed.currentTarget)}
            >
              <Show when={resizable("start")}>
                <span class="culmen-scheduler__edge" data-span-edge="start" />
              </Show>
              <span class="culmen-scheduler__title">{shown().title}</span>
              <Show when={time()}>
                {(shownTime) => (
                  <>
                    {" "}
                    <span class="culmen-scheduler__time">{shownTime()}</span>
                  </>
                )}
              </Show>
              <Show when={resizable("end")}>
                <span class="culmen-scheduler__edge" data-span-edge="end" />
              </Show>
            </button>
          </li>
        )}
      </Show>
    );
  };

  const More = (more: { date: string }) => {
    const button = useSlot("span", () => ({ value: moreId(more.date) }), {
      class: "culmen-scheduler__more",
    });
    const count = () => arrangement().more.get(more.date) ?? 0;
    const at = () => dates().indexOf(more.date);
    return (
      <li
        class="culmen-scheduler__item"
        data-more=""
        style={{ "--track": Math.floor(at() / 7), "--start": (at() % 7) / 7, "--size": 1 / 7 }}
      >
        <button
          type="button"
          {...button}
          aria-label={t("scheduler.moreOn", {
            count: count(),
            date: format().when({ start: more.date, end: more.date }),
          })}
          onClick={(event) => {
            const details = press(event);
            setView("day", details);
            if (!details.canceled) setDate(more.date, press(event));
          }}
        >
          {t("scheduler.more", { count: count() })}
        </button>
      </li>
    );
  };

  const Drawn = (area: { layer: Layer }) => (
    <Show when={drawn()?.layer === area.layer && drawn()}>
      {(place) => {
        const { tracks, length } =
          area.layer === "bars"
            ? { tracks: () => weeks().map((week) => week[0]!), length: () => weeks()[0]!.length }
            : { tracks: dates, length: () => dayMinutes };
        return (
          <span
            class="culmen-scheduler__drawn"
            aria-hidden="true"
            style={{
              "--track": tracks().indexOf(place().track),
              "--start": place().start / length(),
              "--size": (place().end - place().start) / length(),
            }}
          />
        );
      }}
    </Show>
  );

  const Track = (track: { layer: Layer; value: string; children?: JSX.Element }) => {
    const slot = useSlot("track", () => ({ value: trackKey(track.layer, track.value) }));
    return (
      <div {...slot} class="culmen-scheduler__track">
        {track.children}
      </div>
    );
  };

  const eventDetails = (event: () => T) => {
    const current = merge(event) as T;
    return props.children?.(current);
  };

  const weekday = createMemo(
    () => new Intl.DateTimeFormat(locale(), { weekday: "short", timeZone: "UTC" }),
  );
  const hours = createMemo(() => {
    const hour = new Intl.DateTimeFormat(locale(), { hour: "numeric", timeZone: "UTC" });
    return Array.from({ length: 24 }, (_, index) => hour.format(index * 3_600_000));
  });
  const nowPlace = createMemo(() => {
    const time = now();
    if (time === undefined || view() === "month") return undefined;
    const at = clockOf(time, zone());
    const track = dates().indexOf(at.date);
    return track < 0 ? undefined : { track, start: at.minute / dayMinutes };
  });

  return (
    <div
      role="group"
      {...rest}
      ref={[
        (element: HTMLDivElement) => {
          root = element;
        },
        props.ref,
      ]}
      class={["culmen-scheduler", merged.class]}
      data-view={view()}
      style={{ "--culmen-scheduler-days": weeks()[0]?.length }}
    >
      <span class="culmen-scheduler__hint" id={`${id}-hint`}>
        {t("scheduler.hint")}
      </span>
      <div class="culmen-scheduler__toolbar">
        <div class="culmen-scheduler__period" aria-live="polite">
          {formatPeriod(view(), date(), weeks()[0] ?? [date()], locale())}
        </div>
        <div class="culmen-scheduler__steps">
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => setDate(today() ?? date(), press(event))}
          >
            {t("scheduler.today")}
          </Button>
          <IconButton
            size="sm"
            icon={chevronLeftIcon}
            aria-label={t("scheduler.previous")}
            tooltip={false}
            onClick={(event) => setDate(stepDate(view(), date(), -1), press(event))}
          />
          <IconButton
            size="sm"
            icon={chevronRightIcon}
            aria-label={t("scheduler.next")}
            tooltip={false}
            onClick={(event) => setDate(stepDate(view(), date(), 1), press(event))}
          />
        </div>
        <Show when={merged.views.length > 1 || !merged.views.includes(view())}>
          <ToggleGroup
            class="culmen-scheduler__views"
            aria-label={t("scheduler.view")}
            value={[view()]}
            onValueChange={(value, details) => {
              const next = value.find((entry) => entry !== view());
              if (next) setView(next as ScheduleView, details);
              else details.cancel();
            }}
          >
            <For each={merged.views}>
              {(entry) => (
                <Toggle value={entry} variant="outline" size="sm">
                  {t(`scheduler.${entry}`)}
                </Toggle>
              )}
            </For>
          </ToggleGroup>
        </Show>
        {props.toolbar}
      </div>
      <div
        class="culmen-scheduler__viewport"
        style={{ "--culmen-scheduler-pinned-rows": view() === "month" ? 0 : arrangement().lanes }}
        onPointerDown={({ timeStamp }) => {
          pressedAt = timeStamp;
        }}
        onFocusIn={noteFocus}
        onFocusOut={noteBlur}
        ref={(element) => {
          viewport = element;
        }}
      >
        <div class="culmen-scheduler__head" aria-hidden="true">
          <For each={weeks()[0]}>
            {(day) => (
              <span
                class="culmen-scheduler__weekday"
                data-today={day === today() && view() !== "month" ? "" : undefined}
              >
                {weekday().format(readTime(day))}
                <Show when={view() !== "month"}>
                  {" "}
                  <span class="culmen-scheduler__date">{Number(day.slice(8))}</span>
                </Show>
              </span>
            )}
          </For>
        </div>
        <Show when={view() === "month" || barIds().length > 0}>
          <div
            class="culmen-scheduler__bars"
            style={{ "--lanes": arrangement().lanes + (moreDates().length > 0 ? 1 : 0) }}
          >
            <Show when={view() !== "month"}>
              <span class="culmen-scheduler__label" aria-hidden="true">
                {t("scheduler.allDay")}
              </span>
            </Show>
            <div class="culmen-scheduler__days">
              <For each={weeks()} keyed={(week) => week[0]!}>
                {(week) => (
                  <Track layer="bars" value={week()[0]!}>
                    <Show when={view() === "month"}>
                      <For each={week()}>
                        {(day) => (
                          <span
                            class="culmen-scheduler__date"
                            aria-hidden="true"
                            data-today={day === today() ? "" : undefined}
                            data-outside={day.slice(0, 7) === date().slice(0, 7) ? undefined : ""}
                          >
                            {Number(day.slice(8))}
                          </span>
                        )}
                      </For>
                    </Show>
                  </Track>
                )}
              </For>
              <Drawn layer="bars" />
              <ul
                class="culmen-scheduler__events"
                role="list"
                aria-label={t(view() === "month" ? "scheduler.events" : "scheduler.allDay")}
              >
                <For each={barIds()}>{(part) => <Item part={part} layer="bars" />}</For>
                <For each={moreDates()}>{(day) => <More date={day} />}</For>
              </ul>
            </div>
          </div>
        </Show>
        <Show when={view() !== "month"}>
          <div class="culmen-scheduler__times">
            <div class="culmen-scheduler__hours" aria-hidden="true">
              <For each={hours()}>
                {(hour) => <span class="culmen-scheduler__hour">{hour}</span>}
              </For>
            </div>
            <div class="culmen-scheduler__days">
              <For each={dates()}>{(day) => <Track layer="timed" value={day} />}</For>
              <Show when={nowPlace()}>
                {(place) => (
                  <span
                    class="culmen-scheduler__now"
                    aria-hidden="true"
                    style={{ "--track": place().track, "--start": place().start }}
                  />
                )}
              </Show>
              <Drawn layer="timed" />
              <ul class="culmen-scheduler__events" role="list" aria-label={t("scheduler.events")}>
                <For each={timedIds()}>{(part) => <Item part={part} layer="timed" />}</For>
              </ul>
            </div>
          </div>
        </Show>
      </div>
      <Show when={Editor()}>
        {(Loaded) => (
          <Show when={byId().get(opened() ?? "")}>
            {(event) => (
              <Dynamic
                component={Loaded()}
                event={event()}
                when={format().when(event())}
                anchor={anchor()!}
                returnTo={() => focusTarget(lastOpened)}
                timeZone={merged.timeZone}
                editable={canMove(event())}
                onMove={(request: EventMoveRequest, submitted: Event) =>
                  change(request, createChange("submit", { source: "keyboard", event: submitted }))
                }
                onClose={(cause) => {
                  closedAt = cause?.timeStamp;
                  setOpened(null);
                }}
              >
                {eventDetails(event)}
              </Dynamic>
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}

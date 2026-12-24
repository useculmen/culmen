import {
  createEffect,
  createMemo,
  createUniqueId,
  For,
  merge,
  omit,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { schedulerMessages, type ChangeDetails } from "@culmen/core";
import {
  clockOf,
  dayMinutes,
  layoutSchedule,
  moveEvent,
  readTime,
  shownWeeks,
  timeAtMinute,
  shiftEvent,
  type ScheduleChangeDetails,
  type ScheduledEvent,
  type ScheduleView,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  announce,
  arrangeSchedule,
  moreId,
  timePrimitive,
  trackKey,
  type ScheduleArrangement,
  type SpanShift,
} from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { useMessages } from "../locale/locale.tsx";
import { createMoving } from "../moving.ts";
import {
  createKeptFocus,
  createSchedule,
  EventButton,
  press,
  sameFields,
  sameList,
  ScheduleDetails,
  ScheduleToolbar,
  type ScheduleProps,
} from "../schedule.tsx";

export type { ScheduleChangeDetails, ScheduledEvent, ScheduleView };

export interface SchedulerSlot {
  start: string;
  end: string;
}

export interface SchedulerProps<T extends ScheduledEvent>
  extends ScheduleProps<T>, Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  weekStartsOn?: Weekday;
  startHour?: number;
  onSlotSelect?: (slot: SchedulerSlot, details: ChangeDetails) => void;
}

type Layer = "bars" | "timed";

const step = 15;
const mostLanes = 3;
const shortest = 30;

export function Scheduler<T extends ScheduledEvent>(props: SchedulerProps<T>) {
  const { t, locale } = useMessages(schedulerMessages);
  const merged = merge(
    {
      weekStartsOn: 1 as Weekday,
      startHour: 8,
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
    "onEventPress",
    "onSlotSelect",
    "toolbar",
    "children",
    "class",
  );
  const id = createUniqueId();
  const calendar = createSchedule(props);
  const { zone, now, today, date, view, events, byId, format, canMove, change, opened } = calendar;

  const layoutOptions = () => ({
    ...zone(),
    show: view() === "month" ? ("bars" as const) : ("both" as const),
  });
  const weeks = createMemo(() => shownWeeks(view(), date(), merged.weekStartsOn));
  const dates = createMemo(() => weeks().flat());
  const layout = createMemo(() => layoutSchedule(events(), weeks(), layoutOptions()));
  const parts = createMemo(
    () => new Map([...layout().bars, ...layout().timed].map((part) => [part.id, part])),
  );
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

  let pressedAt = 0;
  let closedAt: number | undefined;
  const schedule = usePrimitive(timePrimitive, () => ({
    layers: {
      bars: {
        axis: "x",
        tracks: weeks().map((week) => week[0]!),
        length: weeks()[0]?.length ?? 1,
        step: 1,
        wraps: true,
      },
      timed: { axis: "y", tracks: dates(), length: dayMinutes, step },
    } as const,
    settled: events(),
    layerOf,
    fit: (part, shift, from, by): SpanShift | undefined => {
      const event = partEvent(part);
      if (!event || !canMove(event)) return undefined;
      const resizes = shift.start === from.start && shift.end !== from.end;
      if (
        by === "key" &&
        resizes &&
        (event.keepsLength || (layerOf(part) === "bars" && event.start.includes("T")))
      ) {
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
    shift: (part, shift, details): boolean | "asks" => {
      const answer = change(requestShift(part, shift), details);
      return answer === "asks" ? answer : answer === "moved";
    },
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
    landed: () => {
      const event = calendar.landed();
      return event && t("scheduler.drop", { event: event.title, when: format().when(event) });
    },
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
  const { noteFocus, noteBlur } = createKeptFocus({
    ids: () => [barIds(), timedIds(), moreDates()],
    element: api.element,
    eventOf: (part) => untrack(shownById).get(part)?.event,
    target: focusTarget,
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
    });
    const time = () => event() && format().clock(event()!, item.layer === "timed");
    const label = () => {
      const shown = event();
      if (!shown) return undefined;
      const when = item.layer === "timed" ? format().day(shown) : format().when(shown);
      return `${[shown.title, time()].filter(Boolean).join(" ")}, ${when}`;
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
            <EventButton
              handle={handle}
              event={shown()}
              label={label()}
              time={time()}
              opened={opened() === shown().id}
              short={(place()?.size ?? 1) * dayMinutes <= shortest}
              startsBefore={part()?.startsBefore}
              endsAfter={part()?.endsAfter}
              resizable={
                canMove(shown()) &&
                !shown().keepsLength &&
                (item.layer === "timed" || !shown().start.includes("T"))
              }
              onOpen={(target, pressed) => calendar.open(shown().id, target, pressed)}
            />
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
            calendar.setView("day", details);
            if (!details.canceled) calendar.setDate(more.date, press(event));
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
      <ScheduleToolbar schedule={calendar} days={weeks()[0] ?? [date()]}>
        {props.toolbar}
      </ScheduleToolbar>
      <div
        class="culmen-scheduler__viewport"
        role="application"
        aria-label={t("scheduler.events")}
        aria-describedby={events().some(canMove) ? `${id}-hint` : undefined}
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
      <ScheduleDetails
        schedule={calendar}
        returnTo={focusTarget}
        onClose={(cause) => {
          closedAt = cause?.timeStamp;
        }}
      >
        {props.children}
      </ScheduleDetails>
    </div>
  );
}

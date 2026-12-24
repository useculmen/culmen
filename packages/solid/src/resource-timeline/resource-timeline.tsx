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
  layoutResources,
  moveEvent,
  readTime,
  resourceDays,
  shiftEvent,
  timeAtMinute,
  unassigned,
  type ScheduledEvent,
  type SchedulePart,
  type ScheduleResource,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  announce,
  arrangeResources,
  timePrimitive,
  trackKey,
  type ResourceArrangement,
  type SpanShift,
} from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { useMessages } from "../locale/locale.tsx";
import { createMoving } from "../moving.ts";
import {
  createKeptFocus,
  createSchedule,
  EventButton,
  sameFields,
  sameList,
  ScheduleDetails,
  ScheduleToolbar,
  type ScheduleProps,
} from "../schedule.tsx";

export type { ScheduleResource };

export interface ResourceTimelineSlot {
  start: string;
  end: string;
  resource: string;
}

export interface ResourceTimelineProps<T extends ScheduledEvent, R extends ScheduleResource>
  extends ScheduleProps<T>, Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  resources: readonly R[];
  resourceLabel?: string;
  resourceContent?: (resource: R) => JSX.Element;
  weekStartsOn?: Weekday;
  startHour?: number;
  onSlotSelect?: (slot: ResourceTimelineSlot, details: ChangeDetails) => void;
}

const layer = "resources";
const step = 15;
const shortest = 30;

export function ResourceTimeline<T extends ScheduledEvent, R extends ScheduleResource>(
  props: ResourceTimelineProps<T, R>,
) {
  const { t, locale } = useMessages(schedulerMessages);
  const merged = merge({ weekStartsOn: 1 as Weekday, startHour: 8 }, props);
  const rest = omit(
    merged,
    "events",
    "defaultEvents",
    "onEventsChange",
    "resources",
    "resourceLabel",
    "resourceContent",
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

  const days = createMemo(() => resourceDays(view(), date(), merged.weekStartsOn), {
    equals: sameList,
  });
  const byHour = () => days().length === 1;
  const length = () => (byHour() ? dayMinutes : days().length);
  const resources = createMemo(() => new Map(props.resources.map((entry) => [entry.id, entry])));
  const layoutOptions = () => ({ ...zone(), resources: new Set(resources().keys()) });
  const layout = createMemo(() => layoutResources(events(), days(), layoutOptions()));
  const partById = createMemo(() => new Map(layout().map((part) => [part.id, part])));
  const tracks = createMemo(
    () => [
      ...(layout().some(({ track }) => track === unassigned) ? [unassigned] : []),
      ...resources().keys(),
    ],
    { equals: sameList },
  );
  const nameOf = (track: string) => resources().get(track)?.label ?? t("scheduler.unassigned");
  const partEvent = (part: string) => byId().get(partById().get(part)?.event ?? "");
  const isShown = (event: T) => layoutResources([event], days(), layoutOptions()).length > 0;

  const requestShift = (part: string, { across, start, end }: SpanShift) => {
    const event = partEvent(part);
    const from = tracks().indexOf(partById().get(part)?.track ?? "");
    const target = tracks()[from + across];
    if (!event || target === undefined || (across !== 0 && target === unassigned)) return undefined;
    const request = shiftEvent(event, { start, end }, byHour() ? "minute" : "day", zone());
    return request && { ...request, ...(across !== 0 && { resource: target }) };
  };
  const shiftedTo = (part: string, shift: SpanShift): T | undefined => {
    const event = partEvent(part);
    const request = event && requestShift(part, shift);
    return request && (moveEvent([event], request, zone())?.events[0] ?? event);
  };
  const fixedTimes = (event: T) => byHour() && !event.start.includes("T");
  const when = (event: T) => `${format().when(event)}, ${nameOf(event.resource ?? unassigned)}`;

  let pressedAt = 0;
  let closedAt: number | undefined;
  const timeline = usePrimitive(timePrimitive, () => ({
    layers: {
      [layer]: {
        axis: "x" as const,
        tracks: tracks(),
        length: length(),
        step: byHour() ? step : 1,
      },
    },
    settled: events(),
    layerOf: (part): string | undefined => (partById().has(part) ? layer : undefined),
    fit: (part, wanted, from, by): SpanShift | undefined => {
      const event = partEvent(part);
      if (!event || !canMove(event)) return undefined;
      const resizes = wanted.start === from.start && wanted.end !== from.end;
      const moves = wanted.start !== from.start;
      const fixed = fixedTimes(event);
      if (
        by === "key" &&
        ((fixed && (moves || resizes)) ||
          (resizes && (event.keepsLength || (!byHour() && event.start.includes("T")))))
      ) {
        announce(
          t(moves ? "scheduler.sameTimes" : "scheduler.sameLength", { event: event.title }),
          {
            priority: "assertive",
          },
        );
        return undefined;
      }
      const shift = fixed ? { across: wanted.across, start: 0, end: 0 } : wanted;
      const moved = shiftedTo(part, shift);
      return moved && isShown(moved) ? shift : undefined;
    },
    shift: (part, shift, details): boolean | "asks" => {
      const answer = change(requestShift(part, shift), details);
      return answer === "asks" ? answer : answer === "moved";
    },
    draw:
      props.onSlotSelect && opened() === null
        ? ({ track, start, end }, details) => {
            if (closedAt === pressedAt || track === unassigned) return;
            const [first] = days();
            props.onSlotSelect?.(
              {
                ...(byHour()
                  ? { start: timeAtMinute(first!, start), end: timeAtMinute(first!, end) }
                  : { start: days()[start]!, end: days()[end - 1]! }),
                resource: track,
              },
              details,
            );
          }
        : undefined,
    landed: () => {
      const event = calendar.landed();
      return event && t("scheduler.drop", { event: event.title, when: when(event) });
    },
    beside: (part, key): string | undefined => untrack(arrangement).beside(part, key),
    message: (type, part, shift) => {
      const event = shiftedTo(part, shift);
      return event ? t(`scheduler.${type}`, { event: event.title, when: when(event) }) : "";
    },
  }));
  const { slot: useSlot, api } = timeline;
  const { held, moving: movingPart, drawn } = createMoving(timeline.instance, events);
  const moving = createMemo(() => {
    const current = movingPart();
    const event = current && shiftedTo(current.id, current.shift);
    return event && { part: current.id, event };
  });
  const shownById = createMemo(() => {
    const current = moving();
    const [part] = current ? layoutResources([current.event], days(), layoutOptions()) : [];
    return part ? new Map(partById()).set(current!.part, part) : partById();
  });
  const arrange = (parts: Iterable<SchedulePart>, least?: ReadonlyMap<string, number>) =>
    arrangeResources([...parts], tracks(), {
      length: length(),
      shortest: byHour() ? shortest : 1,
      least,
    });
  const settled = createMemo((): ResourceArrangement => arrange(layout()));
  const arrangement = createMemo((): ResourceArrangement =>
    moving()
      ? arrange(
          shownById().values(),
          new Map(settled().rows.map(({ id: row, lanes }) => [row, lanes])),
        )
      : settled(),
  );
  const partIds = createMemo(
    () => {
      const row = new Map(tracks().map((track, index) => [track, index]));
      return layout()
        .toSorted(
          (one, other) => row.get(one.track)! - row.get(other.track)! || one.start - other.start,
        )
        .map((part) => part.id);
    },
    { equals: sameList },
  );

  createEffect(tracks, () => api.cancel(), { defer: true });

  let viewport: HTMLDivElement | undefined;
  const firstLook = createMemo(
    () => ({ hours: byHour(), at: days().indexOf(date()) / days().length }),
    { equals: sameFields },
  );
  createEffect(firstLook, ({ hours, at }) => {
    const area = viewport?.querySelector<HTMLElement>(".culmen-resource-timeline__area");
    if (!area) return;
    const across = area.offsetWidth * (hours ? merged.startHour / 24 : Math.max(at, 0));
    viewport!.scrollTo({
      left: getComputedStyle(area).direction === "rtl" ? -across : across,
    });
  });
  createEffect(
    () => held(),
    (current) => {
      if (current?.by === "key" && !current.dropped)
        api.element(current.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
  );
  const focusTarget = (event: string | undefined) =>
    untrack(() => {
      const ids = partIds();
      const part = ids.find((entry) => partById().get(entry)?.event === event) ?? ids[0];
      return part === undefined ? undefined : api.element(part);
    });
  const { noteFocus, noteBlur } = createKeptFocus({
    ids: partIds,
    element: api.element,
    eventOf: (part) => untrack(partById).get(part)?.event,
    target: focusTarget,
  });

  const Item = (item: { part: string }) => {
    const part = createMemo(() => shownById().get(item.part), { equals: sameFields });
    const event = createMemo(() => {
      const shown = part()?.event;
      const current = moving()?.event;
      return current && current.id === shown ? current : byId().get(shown ?? "");
    });
    const place = createMemo(() => arrangement().places.get(item.part), { equals: sameFields });
    const handle = useSlot("span", () => ({ value: item.part }), {
      class: "culmen-scheduler__event",
    });
    const time = () => event() && format().clock(event()!, byHour());
    const label = () => {
      const shown = event();
      if (!shown) return undefined;
      const dates = byHour() ? format().day(shown) : format().when(shown);
      const owner = nameOf(shown.resource ?? unassigned);
      return `${[shown.title, time()].filter(Boolean).join(" ")}, ${dates}, ${owner}`;
    };
    return (
      <Show when={event()}>
        {(shown) => (
          <li
            class="culmen-resource-timeline__item"
            style={{
              "--row": place()?.row,
              "--above": place()?.above,
              "--lane": place()?.lane,
              "--start": place()?.start,
              "--size": place()?.size,
            }}
          >
            <EventButton
              handle={handle}
              event={shown()}
              label={label()}
              time={time()}
              opened={opened() === shown().id}
              short
              startsBefore={part()?.startsBefore}
              endsAfter={part()?.endsAfter}
              resizable={
                canMove(shown()) && !shown().keepsLength && byHour() === shown().start.includes("T")
              }
              onOpen={(target, pressed) => calendar.open(shown().id, target, pressed)}
            />
          </li>
        )}
      </Show>
    );
  };

  const rowById = createMemo(() => new Map(arrangement().rows.map((row) => [row.id, row])));
  const lanesOf = (track: string) => rowById().get(track)?.lanes ?? 1;

  const Track = (track: { id: string }) => {
    const slot = useSlot("track", () => ({ value: trackKey(layer, track.id) }));
    return (
      <div
        {...slot}
        class="culmen-resource-timeline__track"
        style={{ "--lanes": lanesOf(track.id) }}
      />
    );
  };
  const Name = (name: { id: string }) => {
    const resource = () => resources().get(name.id);
    const current = merge(resource) as R;
    return (
      <li class="culmen-resource-timeline__name" style={{ "--lanes": lanesOf(name.id) }}>
        <Show when={resource()} fallback={t("scheduler.unassigned")}>
          {props.resourceContent ? props.resourceContent(current) : resource()?.label}
        </Show>
      </li>
    );
  };

  const ticks = createMemo(() => {
    const dates = days();
    if (dates.length === 1) {
      const hour = new Intl.DateTimeFormat(locale(), { hour: "numeric", timeZone: "UTC" });
      return Array.from({ length: 24 }, (_, index) => ({
        key: String(index),
        label: hour.format(index * 3_600_000),
        today: false,
      }));
    }
    const weekday = new Intl.DateTimeFormat(locale(), {
      weekday: dates.length > 7 ? "narrow" : "short",
      timeZone: "UTC",
    });
    return dates.map((day) => ({
      key: day,
      label: `${weekday.format(readTime(day))} ${Number(day.slice(8))}`,
      today: day === today(),
    }));
  });
  const nowPlace = createMemo(() => {
    const time = now();
    if (time === undefined || !byHour()) return undefined;
    const at = clockOf(time, zone());
    return at.date === days()[0] ? at.minute / dayMinutes : undefined;
  });

  return (
    <div
      role="group"
      {...rest}
      class={["culmen-resource-timeline", merged.class]}
      data-view={view()}
      style={{
        "--culmen-resource-timeline-ticks": ticks().length,
        "--culmen-resource-timeline-rows": tracks().length,
        "--culmen-resource-timeline-lanes": arrangement().lanes,
      }}
    >
      <span class="culmen-scheduler__hint" id={`${id}-hint`}>
        {t("scheduler.hint")}
      </span>
      <ScheduleToolbar schedule={calendar} days={days()}>
        {props.toolbar}
      </ScheduleToolbar>
      <div
        class="culmen-resource-timeline__viewport"
        onPointerDown={({ timeStamp }) => {
          pressedAt = timeStamp;
        }}
        onFocusIn={noteFocus}
        onFocusOut={noteBlur}
        ref={(element) => {
          viewport = element;
        }}
      >
        <div class="culmen-resource-timeline__head" aria-hidden="true">
          <span class="culmen-resource-timeline__corner">
            {merged.resourceLabel ?? t("scheduler.resource")}
          </span>
          <For each={ticks()} keyed={(tick) => tick.key}>
            {(tick) => (
              <span
                class="culmen-resource-timeline__tick"
                data-today={tick().today ? "" : undefined}
              >
                {tick().label}
              </span>
            )}
          </For>
        </div>
        <div class="culmen-resource-timeline__body">
          <ul
            class="culmen-resource-timeline__names"
            role="list"
            aria-label={merged.resourceLabel ?? t("scheduler.resource")}
          >
            <For each={tracks()}>{(track) => <Name id={track} />}</For>
          </ul>
          <div
            class="culmen-resource-timeline__area"
            role="application"
            aria-label={t("scheduler.events")}
            aria-describedby={events().some(canMove) ? `${id}-hint` : undefined}
          >
            <For each={tracks()}>{(track) => <Track id={track} />}</For>
            <Show when={nowPlace() !== undefined}>
              <span
                class="culmen-resource-timeline__now"
                aria-hidden="true"
                style={{ "--start": nowPlace() }}
              />
            </Show>
            <Show when={drawn()?.track !== unassigned && drawn()}>
              {(place) => (
                <span
                  class="culmen-resource-timeline__drawn"
                  aria-hidden="true"
                  style={{
                    "--row": tracks().indexOf(place().track),
                    "--above": rowById().get(place().track)?.above,
                    "--start": place().start / length(),
                    "--size": (place().end - place().start) / length(),
                  }}
                />
              )}
            </Show>
            <ul
              class="culmen-resource-timeline__events"
              role="list"
              aria-label={t("scheduler.events")}
            >
              <For each={partIds()}>{(part) => <Item part={part} />}</For>
            </ul>
          </div>
        </div>
      </div>
      <ScheduleDetails
        schedule={calendar}
        resources={props.resources}
        {...(merged.resourceLabel !== undefined && { resourceLabel: merged.resourceLabel })}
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

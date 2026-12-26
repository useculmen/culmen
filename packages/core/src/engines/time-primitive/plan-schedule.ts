import {
  clockOf,
  dayMinutes,
  layoutSchedule,
  shiftEvent,
  timeAtMinute,
  type ScheduleLayout,
  type SchedulePart,
  type ScheduleView,
} from "../time/schedule-view.ts";
import { movePlain } from "../time/move-plain.ts";
import type { ScheduledEvent } from "../time/schedule.ts";
import { arrangeSchedule, moreId, type ScheduleArrangement } from "./arrange.ts";
import type { DrawnSpan } from "./index.ts";
import {
  eventsById,
  rememberLast,
  type HeldSpan,
  type ShownSpans,
  type SpanPlan,
} from "./span-plan.ts";

export type ScheduleLayer = "bars" | "timed";

export const shortestEvent = 30;

export const minuteStep = 15;

const mostLanes = 3;

export interface ShownSchedule<T extends ScheduledEvent> extends ShownSpans<T> {
  arrangement: ScheduleArrangement;
  bars: readonly string[];
  timed: readonly string[];
  more: readonly string[];
}

export interface ScheduleSlot {
  start: string;
  end: string;
}

export interface SchedulePlan<T extends ScheduledEvent> extends SpanPlan<
  T,
  ScheduleSlot,
  ShownSchedule<T>
> {
  dates: readonly string[];
  focusPart: (shown: ShownSchedule<T>, event: string | undefined) => string | undefined;
  placeOfDraw: (drawn: DrawnSpan) => { track: number; start: number; size: number };
  placeOfMore: (date: string) => { track: number; start: number; size: number };
  placeOfTime: (time: number | undefined) => { track: number; start: number } | undefined;
}

const partsOf = ({ bars, timed }: ScheduleLayout): ReadonlyMap<string, SchedulePart> =>
  new Map([...bars, ...timed].map((part) => [part.id, part]));

export const planSchedule = <T extends ScheduledEvent>(
  events: readonly T[],
  {
    view,
    weeks,
    timeZone,
  }: { view: ScheduleView; weeks: readonly (readonly string[])[]; timeZone: string },
): SchedulePlan<T> => {
  const zone = { timeZone };
  const dates = weeks.flat();
  const days = weeks[0]?.length ?? 1;
  const firstDays = weeks.map((week) => week[0]!);
  const layOut = (shown: readonly T[]) =>
    layoutSchedule(shown, weeks, { ...zone, show: view === "month" ? "bars" : "both" });

  const layout = layOut(events);
  const parts = partsOf(layout);
  const timedParts = new Set(layout.timed.map(({ id }) => id));
  const eventOf = eventsById(events, parts);
  const layerOf = (part: string): ScheduleLayer | undefined =>
    timedParts.has(part) ? "timed" : parts.has(part) ? "bars" : undefined;

  const request: SchedulePlan<T>["request"] = (part, { across, start, end }) => {
    const event = eventOf(part);
    if (!event) return undefined;
    const timed = timedParts.has(part);
    const over = across * (timed ? dayMinutes : days);
    return shiftEvent(
      event,
      { start: start + over, end: end + over },
      timed ? "minute" : "day",
      zone,
    );
  };
  const shifted: SchedulePlan<T>["shifted"] = (part, shift) => {
    const event = eventOf(part);
    const wanted = event && request(part, shift);
    return wanted && (movePlain([event], wanted, zone)?.events[0] ?? event);
  };

  const arrange = (shown: ScheduleLayout, held?: HeldSpan, moved?: T): ShownSchedule<T> => {
    const arrangement = arrangeSchedule(shown, {
      weeks,
      minutes: dayMinutes,
      shortest: shortestEvent,
      ...(view !== "day" && { mostLanes }),
      always: held?.id,
    });
    const shownParts = partsOf(shown);
    const ids = (layer: ScheduleLayer) =>
      shown[layer].map(({ id }) => id).filter((id) => arrangement[layer].has(id));
    return {
      arrangement,
      parts: shownParts,
      eventOf: eventsById(events, shownParts, moved),
      bars: ids("bars"),
      timed: ids("timed"),
      more: [...arrangement.more.keys()],
    };
  };
  const layOutMoved = (held: HeldSpan, event: T): ScheduleLayout => {
    const moved = layOut([event]);
    const place = (layer: ScheduleLayer) => {
      const next = moved[layer];
      const last = next.at(-1);
      const kept =
        last && next.every((part) => part.id !== held.id)
          ? [...next.slice(0, -1), { ...last, id: held.id }]
          : next;
      const at = layout[layer].findIndex((part) => part.event === event.id);
      const others = layout[layer].filter((part) => part.event !== event.id);
      return at < 0 ? [...others, ...kept] : others.toSpliced(at, 0, ...kept);
    };
    return { bars: place("bars"), timed: place("timed") };
  };
  const settled = arrange(layout);
  const showHeld = rememberLast((held: HeldSpan) => {
    const event = shifted(held.id, held.shift);
    return event ? arrange(layOutMoved(held, event), held, event) : settled;
  });

  return {
    dates,
    layers: {
      bars: { axis: "x", tracks: firstDays, length: days, step: 1, wraps: true },
      timed: { axis: "y", tracks: dates, length: dayMinutes, step: minuteStep },
    },
    layerOf,
    eventOf,
    request,
    shifted,
    fit: (part, shift, from, by) => {
      const layer = layerOf(part);
      const event = eventOf(part);
      if (!event || !layer) return undefined;
      const resizes = shift.start === from.start && shift.end !== from.end;
      const isLengthFixed = event.keepsLength || (layer === "bars" && event.start.includes("T"));
      if (by === "key" && resizes && isLengthFixed) return "sameLength";
      const moved = shifted(part, shift);
      return moved && layOut([moved])[layer].length > 0 ? shift : undefined;
    },
    slot: ({ layer, track, start, end }) => {
      if (layer === "timed")
        return { start: timeAtMinute(track, start), end: timeAtMinute(track, end) };
      const from = dates.indexOf(track);
      return { start: dates[from + start]!, end: dates[from + end - 1]! };
    },
    show: (held) => (held ? showHeld(held) : settled),
    focusPart: ({ arrangement: { bars, timed, more }, parts: shownParts }, event) => {
      const shown = [...bars.keys(), ...timed.keys()];
      const own = shown.find((part) => shownParts.get(part)?.event === event);
      const hidden = layout.bars.find((part) => part.event === event);
      const day = hidden && dates[dates.indexOf(hidden.track) + hidden.start];
      return own ?? (day !== undefined && more.has(day) ? moreId(day) : shown[0]);
    },
    placeOfDraw: ({ layer, track, start, end }) => {
      const length = layer === "bars" ? days : dayMinutes;
      return {
        track: (layer === "bars" ? firstDays : dates).indexOf(track),
        start: start / length,
        size: (end - start) / length,
      };
    },
    placeOfMore: (date) => {
      const at = dates.indexOf(date);
      return { track: Math.floor(at / 7), start: (at % 7) / 7, size: 1 / 7 };
    },
    placeOfTime: (time) => {
      if (time === undefined || view === "month") return undefined;
      const at = clockOf(time, zone);
      const track = dates.indexOf(at.date);
      return track < 0 ? undefined : { track, start: at.minute / dayMinutes };
    },
  };
};

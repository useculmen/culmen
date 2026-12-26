import { layoutResources, unassigned } from "../time/resource-view.ts";
import {
  clockOf,
  dayMinutes,
  shiftEvent,
  timeAtMinute,
  type SchedulePart,
} from "../time/schedule-view.ts";
import { moveEvent } from "../time/move-event.ts";
import type { ScheduledEvent, ScheduleResource } from "../time/schedule.ts";
import {
  arrangeResources,
  type ResourceArrangement,
  type ResourceRow,
} from "./arrange-resources.ts";
import type { DrawnSpan } from "./index.ts";
import { minuteStep, shortestEvent, type ScheduleSlot } from "./plan-schedule.ts";
import {
  eventsById,
  rememberLast,
  type HeldSpan,
  type ShownSpans,
  type SpanPlan,
} from "./span-plan.ts";

export const resourceLayer = "resources";

export interface ShownResources<T extends ScheduledEvent> extends ShownSpans<T> {
  arrangement: ResourceArrangement;
  rows: ReadonlyMap<string, ResourceRow>;
}

export interface ResourceSlot extends ScheduleSlot {
  resource: string;
}

export interface ResourcePlan<T extends ScheduledEvent> extends SpanPlan<
  T,
  ResourceSlot,
  ShownResources<T>
> {
  byHour: boolean;
  tracks: readonly string[];
  order: readonly string[];
  focusPart: (event: string | undefined) => string | undefined;
  placeOfDraw: (
    drawn: DrawnSpan,
    shown: ShownResources<T>,
  ) => { row: number; above: number | undefined; start: number; size: number };
  startOfTime: (time: number | undefined) => number | undefined;
}

export const planResources = <T extends ScheduledEvent>(
  events: readonly T[],
  {
    days,
    resources,
    timeZone,
  }: { days: readonly string[]; resources: readonly ScheduleResource[]; timeZone: string },
): ResourcePlan<T> => {
  const zone = { timeZone };
  const byHour = days.length === 1;
  const length = byHour ? dayMinutes : days.length;
  const ids = new Set(resources.map(({ id }) => id));
  const layOut = (shown: readonly T[]) => layoutResources(shown, days, { ...zone, resources: ids });
  const layout = layOut(events);
  const parts: ReadonlyMap<string, SchedulePart> = new Map(layout.map((part) => [part.id, part]));
  const eventOf = eventsById(events, parts);
  const tracks = [
    ...(layout.some(({ track }) => track === unassigned) ? [unassigned] : []),
    ...ids,
  ];
  const rowOf = new Map(tracks.map((track, index) => [track, index]));

  const request: ResourcePlan<T>["request"] = (part, { across, start, end }) => {
    const event = eventOf(part);
    const target = tracks[(rowOf.get(parts.get(part)?.track ?? "") ?? -1) + across];
    if (!event || target === undefined || (across !== 0 && target === unassigned)) return undefined;
    const wanted = shiftEvent(event, { start, end }, byHour ? "minute" : "day", zone);
    return wanted && { ...wanted, ...(across !== 0 && { resource: target }) };
  };
  const shifted: ResourcePlan<T>["shifted"] = (part, shift) => {
    const event = eventOf(part);
    const wanted = event && request(part, shift);
    return wanted && (moveEvent([event], wanted, zone)?.events[0] ?? event);
  };

  const arrange = (
    shownParts: ReadonlyMap<string, SchedulePart>,
    moved?: T,
    least?: ReadonlyMap<string, number>,
  ): ShownResources<T> => {
    const arrangement = arrangeResources([...shownParts.values()], tracks, {
      length,
      shortest: byHour ? shortestEvent : 1,
      least,
    });
    return {
      arrangement,
      parts: shownParts,
      eventOf: eventsById(events, shownParts, moved),
      rows: new Map(arrangement.rows.map((row) => [row.id, row])),
    };
  };
  const settled = arrange(parts);
  const showHeld = rememberLast((held: HeldSpan) => {
    const event = shifted(held.id, held.shift);
    if (!event) return settled;
    const [part] = layOut([event]);
    return arrange(
      part ? new Map(parts).set(held.id, part) : parts,
      event,
      new Map(settled.arrangement.rows.map(({ id, lanes }) => [id, lanes])),
    );
  });
  const order = layout
    .toSorted(
      (one, other) => rowOf.get(one.track)! - rowOf.get(other.track)! || one.start - other.start,
    )
    .map(({ id }) => id);

  return {
    byHour,
    tracks,
    order,
    layers: {
      [resourceLayer]: { axis: "x", tracks, length, step: byHour ? minuteStep : 1 },
    },
    layerOf: (part) => (parts.has(part) ? resourceLayer : undefined),
    eventOf,
    request,
    shifted,
    fit: (part, wanted, from, by) => {
      const event = eventOf(part);
      if (!event) return undefined;
      const resizes = wanted.start === from.start && wanted.end !== from.end;
      const moves = wanted.start !== from.start;
      const hasClock = event.start.includes("T");
      const isFixed = byHour && !hasClock;
      const isLengthFixed = isFixed || event.keepsLength || (!byHour && hasClock);
      if (by === "key" && ((isFixed && moves) || (resizes && isLengthFixed)))
        return moves ? "sameTimes" : "sameLength";
      const shift = isFixed ? { across: wanted.across, start: 0, end: 0 } : wanted;
      const moved = shifted(part, shift);
      return moved && layOut([moved]).length > 0 ? shift : undefined;
    },
    slot: ({ track, start, end }) => {
      if (track === unassigned) return undefined;
      const [first] = days;
      return {
        ...(byHour
          ? { start: timeAtMinute(first!, start), end: timeAtMinute(first!, end) }
          : { start: days[start]!, end: days[end - 1]! }),
        resource: track,
      };
    },
    show: (held) => (held ? showHeld(held) : settled),
    focusPart: (event) => order.find((part) => parts.get(part)?.event === event) ?? order[0],
    placeOfDraw: ({ track, start, end }, { rows }) => ({
      row: tracks.indexOf(track),
      above: rows.get(track)?.above,
      start: start / length,
      size: (end - start) / length,
    }),
    startOfTime: (time) => {
      if (time === undefined || !byHour) return undefined;
      const at = clockOf(time, zone);
      return at.date === days[0] ? at.minute / dayMinutes : undefined;
    },
  };
};

import { isLocal, readTime, writeTime } from "./calendar.ts";
import { isDate } from "./days.ts";
import type { Zone } from "./repeat.ts";
import {
  eventSpan,
  type EventMove,
  type EventMoveRequest,
  type EventPlace,
  type ScheduledEvent,
} from "./schedule.ts";

export const lengthened = (event: ScheduledEvent, start: string, zone: Zone) => {
  const onClock = isLocal(event.start) && isLocal(event.end);
  const read = (value: string) => readTime(value, onClock ? {} : zone)!;
  const end = read(start) + read(event.end) - read(event.start);
  return writeTime(end, event.end, onClock ? {} : zone);
};

export const newTimes = (
  event: ScheduledEvent,
  { start, end }: EventMoveRequest,
  zone: Zone,
): Pick<EventPlace, "start" | "end"> | undefined => {
  const span = eventSpan(event, zone);
  if (!span) return start === undefined || end === undefined ? undefined : { start, end };
  const write = (value: string, like: string) => {
    const time = readTime(value, zone);
    return time === undefined || isDate(value) || span.allDay ? value : writeTime(time, like, zone);
  };
  if (end !== undefined)
    return {
      start: start === undefined ? event.start : write(start, event.start),
      end: write(end, event.end),
    };
  if (start === undefined) return { start: event.start, end: event.end };
  if (readTime(start, zone) === undefined || (span.allDay && !isDate(start))) return undefined;
  const clock = span.allDay ? "" : writeTime(span.start, "", zone).slice(10);
  const from = write(isDate(start) ? `${start}${clock}` : start, event.start);
  return { start: from, end: lengthened(event, from, zone) };
};

export const placeOf = ({ start, end, resource }: EventPlace): EventPlace => ({
  start,
  end,
  ...(resource !== undefined && { resource }),
});

export const isSamePlace = (one: EventPlace, other: EventPlace, zone: Zone) => {
  const [before, after] = [eventSpan(one, zone), eventSpan(other, zone)];
  return (
    before?.start === after?.start &&
    before?.end === after?.end &&
    before?.allDay === after?.allDay &&
    one.resource === other.resource
  );
};

export interface MovedEvents<T extends ScheduledEvent> {
  events: T[];
  move: EventMove;
}

export const placesOf = (event: ScheduledEvent, request: EventMoveRequest, zone: Zone) => {
  const times = newTimes(event, request, zone);
  if (!times || !eventSpan(times, zone)) return undefined;
  const resource = request.resource ?? event.resource;
  const from = placeOf(event);
  const to = placeOf({ ...times, ...(resource !== undefined && { resource }) });
  return { from, to, isSame: isSamePlace(from, to, zone) };
};

export const movePlain = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest,
  zone: Zone,
): MovedEvents<T> | undefined => {
  const event = events.find(({ id }) => id === request.event);
  const places = event && placesOf(event, request, zone);
  if (!places || places.isSame) return undefined;
  const { from, to } = places;
  return {
    events: events.map((entry) => (entry === event ? { ...entry, ...to } : entry)),
    move: { event: event.id, from, to },
  };
};

export const isPlainMove = (
  events: readonly ScheduledEvent[],
  { event, repeat }: EventMoveRequest,
): boolean =>
  repeat === undefined && events.some(({ id, repeat: own }) => id === event && own === undefined);

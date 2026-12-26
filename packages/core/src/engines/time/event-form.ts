import type { TimeCalendar } from "./calendar.ts";
import { readTime, writeTime } from "./calendar.ts";
import { isDate } from "./days.ts";
import { followDay } from "./repeat-shift.ts";
import { writeRepeat } from "./repeat-text.ts";
import { clockOf, timeAtMinute } from "./schedule-view.ts";
import {
  eventSpan,
  type EventMoveRequest,
  type ScheduledEvent,
  type ScheduleResource,
} from "./schedule.ts";
import { clockZoneOf, readSeries } from "./series.ts";

type Zone = Pick<TimeCalendar, "timeZone">;

export type EventField = "resource" | "start" | "startTime" | "end" | "endTime";

export type EventEdits = Partial<Record<EventField, string>> & { repeat?: string | null };

export interface EventFields {
  allDay: boolean;
  start: string;
  startTime: string;
  end: string;
  endTime: string;
}

export const eventFields = (
  event: ScheduledEvent,
  edits: EventEdits,
  zone: Zone,
): EventFields | undefined => {
  const { repeat: _repeat, ...typed } = edits;
  const span = eventSpan(event, zone);
  if (!span) return undefined;
  const start = clockOf(span.start, zone);
  const end = clockOf(span.end, zone);
  const clock = ({ date, minute }: typeof start) => timeAtMinute(date, minute).slice(11);
  return {
    allDay: span.allDay,
    start: start.date,
    startTime: clock(start),
    end: span.allDay ? event.end : end.date,
    endTime: clock(end),
    ...typed,
  };
};

export const eventOwner = (
  { resource }: ScheduledEvent,
  edits: EventEdits,
  resources: readonly ScheduleResource[] = [],
): string =>
  [edits.resource, resource].find((entry) => resources.some(({ id }) => id === entry)) ?? "";

export interface RepeatClock {
  start: string;
  timeZone: string;
}

export const repeatClock = (
  { start, timeZone }: Pick<ScheduledEvent, "start" | "timeZone">,
  zone: Zone,
): RepeatClock => {
  const { timeZone: clock = "UTC" } = clockZoneOf({ start, ...(timeZone && { timeZone }) }, zone);
  const time = readTime(start, zone);
  return {
    start: isDate(start) || time === undefined ? start : writeTime(time, "", { timeZone: clock }),
    timeZone: clock,
  };
};

const formStart = (event: ScheduledEvent, edits: EventEdits, zone: Zone) => {
  const fields = eventFields(event, edits, zone);
  const isEdited = edits.start !== undefined || edits.startTime !== undefined;
  if (!fields || !isEdited) return event.start;
  const start = fields.allDay ? fields.start : `${fields.start}T${fields.startTime}`;
  const time = readTime(start, zone);
  return time === undefined ? event.start : writeTime(time, event.start, zone);
};

export const repeatInForm = (
  event: ScheduledEvent,
  series: ScheduledEvent | undefined,
  edits: EventEdits,
  zone: Zone,
): RepeatClock & { value: string | null } => {
  const clock = repeatClock({ ...event, start: formStart(event, edits, zone) }, zone);
  const known = series && readSeries(series, zone);
  const [from, to] = [known?.dayOf(event.start), known?.dayOf(formStart(event, edits, zone))];
  const followed =
    known && from !== undefined && to !== undefined && from !== to
      ? writeRepeat(followDay(known.rule, known.first, from, to), clock)
      : series?.repeat;
  return { ...clock, value: edits.repeat === undefined ? (followed ?? null) : edits.repeat };
};

export const readEventForm = (
  event: ScheduledEvent,
  edits: EventEdits,
  owner: string,
  zone: Zone,
): EventMoveRequest | "order" | undefined => {
  const fields = eventFields(event, edits, zone);
  if (!fields) return undefined;
  const { allDay } = fields;
  const start =
    edits.start === undefined && edits.startTime === undefined
      ? event.start
      : allDay
        ? fields.start
        : `${fields.start}T${fields.startTime}`;
  const from = {
    event: event.id,
    start,
    ...(owner !== event.resource && owner !== "" && { resource: owner }),
    ...(edits.repeat !== undefined && { repeat: edits.repeat }),
  };
  if (event.keepsLength) return from;
  const end =
    edits.end === undefined && edits.endTime === undefined
      ? event.end
      : allDay
        ? fields.end
        : `${fields.end}T${fields.endTime}`;
  const length = (readTime(end, zone) ?? 0) - (readTime(start, zone) ?? 0);
  if (allDay ? length < 0 : length <= 0) return "order";
  return { ...from, end };
};

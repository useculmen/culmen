import type { TimeCalendar } from "./calendar.ts";
import { readTime } from "./calendar.ts";
import { clockOf, timeAtMinute } from "./schedule-view.ts";
import {
  eventSpan,
  type EventMoveRequest,
  type ScheduledEvent,
  type ScheduleResource,
} from "./schedule.ts";

type Zone = Pick<TimeCalendar, "timeZone">;

export type EventField = "resource" | "start" | "startTime" | "end" | "endTime";

export type EventEdits = Partial<Record<EventField, string>>;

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
    ...edits,
  };
};

export const eventOwner = (
  { resource }: ScheduledEvent,
  edits: EventEdits,
  resources: readonly ScheduleResource[] = [],
): string =>
  [edits.resource, resource].find((entry) => resources.some(({ id }) => id === entry)) ?? "";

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

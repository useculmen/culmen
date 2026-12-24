import { activityTones, type ActivityTone } from "../../agent-progress.ts";
import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";
import {
  isLocal,
  readTime,
  startOfNextInterval,
  writeTime,
  type TimeCalendar,
} from "./calendar.ts";
import { isDate } from "./days.ts";
import type { TimeRange } from "./scale.ts";

type Zone = Pick<TimeCalendar, "timeZone">;

export interface ScheduledEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  resource?: string;
  tone?: ActivityTone;
  keepsLength?: boolean;
}

export interface ScheduleResource {
  id: string;
  label: string;
}

export interface EventPlace {
  start: string;
  end: string;
  resource?: string;
}

export interface EventMove {
  event: string;
  from: EventPlace;
  to: EventPlace;
}

export interface EventMoveRequest extends Partial<EventPlace> {
  event: string;
}

export interface ScheduleChangeDetails extends ChangeDetails {
  move: EventMove;
  ask: () => void;
}

export interface EventSpan extends TimeRange {
  allDay: boolean;
}

export const scheduleData = {
  events: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the event that no other has" },
      title: { type: "string", required: true, holds: "The visible name of the event" },
      start: {
        type: "string",
        required: true,
        holds: "When it starts, as an ISO date and time, or as YYYY-MM-DD when it takes whole days",
      },
      end: {
        type: "string",
        required: true,
        holds: "When it ends, written like start. For whole days it is the last day",
      },
      resource: {
        type: "string",
        holds: "The id of the person, room or machine it belongs to",
      },
      tone: { type: "option", options: activityTones, holds: "The color that sets it apart" },
      keepsLength: {
        type: "boolean",
        holds: "Whether it can move but not change its length, such as a milestone",
      },
    },
    holds: "The events, in any order",
  },
} as const satisfies Record<string, DataSpec>;

export const resourceData = {
  resources: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the resource that no other has" },
      label: { type: "string", required: true, holds: "Its visible name" },
    },
    holds: "The people, rooms or machines, in the order they are shown",
  },
} as const satisfies Record<string, DataSpec>;

export const scheduleActions = {
  move: {
    summary: "Move an event to another time, or change when it ends",
    inputs: {
      event: { type: "string", required: true, holds: "The id of the event" },
      start: {
        type: "string",
        holds:
          "Its new start. The event keeps its length when end is left out, and its clock time when this is only a date",
      },
      end: { type: "string", holds: "Its new end" },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;

export const resourceActions = {
  move: {
    ...scheduleActions.move,
    summary: "Move an event to another time or resource, or change when it ends",
    inputs: {
      ...scheduleActions.move.inputs,
      resource: { type: "string", holds: "The id of the resource it goes to" },
    },
  },
} as const satisfies Record<string, ActionSpec>;

export const eventSpan = (
  { start, end }: Pick<EventPlace, "start" | "end">,
  zone: Zone = {},
): EventSpan | undefined => {
  const allDay = isDate(start);
  if (allDay !== isDate(end)) return undefined;
  const from = readTime(start, zone);
  const last = readTime(end, zone);
  if (from === undefined || last === undefined || last < from) return undefined;
  return {
    start: from,
    end: allDay ? startOfNextInterval(last, { unit: "day" }, zone) : last,
    allDay,
  };
};

const lengthened = (event: ScheduledEvent, start: string, zone: Zone) => {
  const onClock = isLocal(event.start) && isLocal(event.end);
  const read = (value: string) => readTime(value, onClock ? {} : zone)!;
  const end = read(start) + read(event.end) - read(event.start);
  return writeTime(end, event.end, onClock ? {} : zone);
};

const newTimes = (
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

const placeOf = ({ start, end, resource }: EventPlace): EventPlace => ({
  start,
  end,
  ...(resource !== undefined && { resource }),
});

export const moveEvent = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest,
  zone: Zone = {},
): { events: T[]; move: EventMove } | undefined => {
  const event = events.find(({ id }) => id === request.event);
  if (!event) return undefined;
  const times = newTimes(event, request, zone);
  const span = times && eventSpan(times, zone);
  if (!span) return undefined;
  const from = placeOf(event);
  const to = placeOf({
    ...times,
    ...((request.resource ?? event.resource) !== undefined && {
      resource: request.resource ?? event.resource!,
    }),
  });
  const before = eventSpan(event, zone);
  const same =
    before?.start === span.start &&
    before.end === span.end &&
    before.allDay === span.allDay &&
    from.resource === to.resource;
  return same
    ? undefined
    : {
        events: events.map((entry) => (entry === event ? { ...entry, ...to } : entry)),
        move: { event: event.id, from, to },
      };
};

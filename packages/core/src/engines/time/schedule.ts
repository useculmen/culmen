import { activityTones, type ActivityTone } from "../../agent-progress.ts";
import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";
import { readTime, startOfNextInterval, type TimeCalendar } from "./calendar.ts";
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
  repeat?: string;
  except?: readonly string[];
  timeZone?: string;
  series?: string;
  occurrence?: string;
}

export const repeatScopeOptions = ["one", "following", "all"] as const;

export type RepeatScope = (typeof repeatScopeOptions)[number];

export interface ScheduleResource {
  id: string;
  label: string;
}

export interface EventPlace {
  start: string;
  end: string;
  resource?: string;
  repeat?: string;
}

export interface EventMove {
  event: string;
  from: EventPlace;
  to: EventPlace;
  occurrence?: string;
  scope?: RepeatScope;
  added?: string;
}

export interface EventMoveRequest extends Partial<Omit<EventPlace, "repeat">> {
  event: string;
  repeat?: string | null;
  occurrence?: string;
  scope?: RepeatScope;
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
      repeat: {
        type: "string",
        holds:
          "How it repeats, as an RRULE of RFC 5545 without the prefix, such as FREQ=WEEKLY;BYDAY=TU",
      },
      except: {
        type: "list",
        of: "string",
        holds: "The starts of the occurrences that do not happen, written like start",
      },
      timeZone: {
        type: "string",
        holds: "The time zone it repeats in, when that is not the one of the calendar",
      },
      series: {
        type: "string",
        holds: "The id of the repeating event, when this event replaces one of its occurrences",
      },
      occurrence: { type: "string", holds: "The start that the replaced occurrence had" },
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
      repeat: {
        type: "string",
        holds: "How it repeats from now on, as an RRULE. Empty text stops the repeat",
      },
      occurrence: {
        type: "string",
        holds: "The start of the occurrence to move, when the event repeats",
      },
      scope: {
        type: "option",
        options: repeatScopeOptions,
        holds:
          "Which occurrences change: this one, this and later ones, or all. The person is asked when it is left out",
      },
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

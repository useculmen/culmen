import { activityTones, type ActivityTone } from "../../agent-progress.ts";
import type { DataSpec } from "../../contract.ts";
import { readTime, startOfInterval, type TimeCalendar, type TimeInterval } from "./calendar.ts";

export interface TimelineEvent {
  id: string;
  time: string;
  title: string;
  description?: string;
  tone?: ActivityTone;
}

export const timelineData = {
  events: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the event that no other has" },
      time: {
        type: "string",
        required: true,
        holds: "When it happens, as YYYY-MM-DD or an ISO date and time",
      },
      title: { type: "string", required: true, holds: "What happened, in a few words" },
      description: { type: "string", holds: "More about it, on a line below the title" },
      tone: {
        type: "option",
        options: activityTones,
        holds: "How it turned out",
      },
    },
    holds: "The events, in the order they are shown",
  },
} as const satisfies Record<string, DataSpec>;

export interface TimeGroup<T> {
  start: number | undefined;
  events: T[];
}

export const groupByTime = <T extends { time: string | number | Date }>(
  events: readonly T[],
  interval: TimeInterval,
  calendar: TimeCalendar = {},
): TimeGroup<T>[] => {
  const groups: TimeGroup<T>[] = [];
  for (const event of events) {
    const time = readTime(event.time, calendar);
    const start = time === undefined ? undefined : startOfInterval(time, interval, calendar);
    const last = groups.at(-1);
    if (last && last.start === start) last.events.push(event);
    else groups.push({ start, events: [event] });
  }
  return groups;
};

import { dateOf, readTime, type TimeCalendar } from "./calendar.ts";
import { groupByTime } from "./events.ts";

export type TimelineGrouping = "day" | "month" | "none";

export interface TimelineRow<T> {
  event: T;
  label: string | undefined;
  dateTime: string | undefined;
}

export interface TimelineSection<T> {
  key: string;
  label: string | undefined;
  dateTime: string | undefined;
  rows: TimelineRow<T>[];
}

export interface TimelineOptions extends Pick<TimeCalendar, "timeZone"> {
  groupBy?: TimelineGrouping;
  locale?: string | undefined;
}

const headings = {
  day: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  month: { month: "long", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const dates = {
  month: { day: "numeric", month: "short" },
  none: { day: "numeric", month: "short", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const clock = { hour: "numeric", minute: "2-digit" } as const;

export const timelineSections = <T extends { time: string }>(
  events: readonly T[],
  { groupBy = "day", timeZone = "UTC", locale }: TimelineOptions = {},
): TimelineSection<T>[] => {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone });
  const withClock = format(
    groupBy === "day" ? { timeStyle: "short" } : { ...dates[groupBy], ...clock },
  );
  const dateOnly = groupBy === "day" ? undefined : format(dates[groupBy]);
  const heading = groupBy === "none" ? undefined : format(headings[groupBy]);

  const rowOf = (event: T): TimelineRow<T> => {
    const time = readTime(event.time, { timeZone });
    if (time === undefined) return { event, label: event.time, dateTime: undefined };
    const formatter = event.time.includes("T") ? withClock : dateOnly;
    return { event, label: formatter?.format(time), dateTime: event.time };
  };

  if (!heading || groupBy === "none")
    return events.length === 0
      ? []
      : [{ key: "all", label: undefined, dateTime: undefined, rows: events.map(rowOf) }];
  const uses = new Map<number | undefined, number>();
  const keyOf = (start: number | undefined) => {
    const used = uses.get(start) ?? 0;
    uses.set(start, used + 1);
    return used === 0 ? String(start) : `${start}-${used}`;
  };
  return groupByTime(events, { unit: groupBy }, { timeZone }).map(({ start, events: group }) => ({
    key: keyOf(start),
    label: start === undefined ? undefined : heading.format(start),
    dateTime:
      start === undefined
        ? undefined
        : dateOf(start, { timeZone }).slice(0, groupBy === "month" ? 7 : 10),
    rows: group.map(rowOf),
  }));
};

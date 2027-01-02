import { pickedDateFormat } from "../../date-format.ts";
import { readTime, writeTime, type TimeCalendar } from "./calendar.ts";
import { dateOfDay, dayOf, weekdayOf, type Weekday } from "./days.ts";
import { plainSpaces } from "./plain-spaces.ts";
import { eventSpan, type EventMoveRequest, type ScheduledEvent } from "./schedule.ts";

export const scheduleViews = ["day", "week", "month"] as const;

export type ScheduleView = (typeof scheduleViews)[number];

export const schedulerViews = [...scheduleViews, "agenda"] as const;

export type SchedulerView = (typeof schedulerViews)[number];

export const dayMinutes = 1440;

export interface SchedulePart {
  id: string;
  event: string;
  track: string;
  start: number;
  end: number;
  startsBefore: boolean;
  endsAfter: boolean;
}

export interface ScheduleLayout {
  bars: SchedulePart[];
  timed: SchedulePart[];
}

type Zone = Pick<TimeCalendar, "timeZone">;

const startOfWeek = (day: number, weekStartsOn: Weekday) =>
  day - ((weekdayOf(day) - weekStartsOn + 7) % 7);

const monthOf = (date: string, by: number) => {
  const [year, month] = date.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(year, month - 1 + by, 1)).toISOString().slice(0, 10);
};

const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => dateOfDay(from + index));

export const shownWeeks = (
  view: ScheduleView,
  date: string,
  weekStartsOn: Weekday = 1,
): string[][] => {
  const day = dayOf(date);
  if (day === undefined) return [];
  if (view === "day") return [[date]];
  const first = view === "week" ? day : dayOf(monthOf(date, 0))!;
  const until = view === "week" ? day + 1 : dayOf(monthOf(date, 1))!;
  const weeks: string[][] = [];
  for (let start = startOfWeek(first, weekStartsOn); start < until; start += 7)
    weeks.push(range(start, start + 7));
  return weeks;
};

export const stepDate = (view: SchedulerView, date: string, by: -1 | 1, shownDays = 7): string => {
  if (view !== "month") return dateOfDay(dayOf(date)! + by * (view === "day" ? 1 : shownDays));
  const first = dayOf(monthOf(date, by))!;
  const days = dayOf(monthOf(date, by + 1))! - first;
  return dateOfDay(first + Math.min(Number(date.slice(8)), days) - 1);
};

export const clockOf = (time: number, zone: Zone = {}) => {
  const [date, clock] = writeTime(time, "", zone).split("T") as [string, string];
  const [hours, minutes] = clock.split(":").map(Number) as [number, number];
  return { date, minute: hours * 60 + minutes };
};

export const timeAtMinute = (date: string, minute: number): string => {
  const total = dayOf(date)! * dayMinutes + minute;
  return new Date(total * 60_000).toISOString().slice(0, 16);
};

export const layoutSchedule = (
  events: readonly ScheduledEvent[],
  weeks: readonly (readonly string[])[],
  { timeZone, show = "both" }: Zone & { show?: "both" | "bars" | "hours" } = {},
): ScheduleLayout => {
  const layout: ScheduleLayout = { bars: [], timed: [] };
  const ids = new Set(events.map(({ id }) => id));
  const shown = weeks.map((week) => ({ first: dayOf(week[0]!)!, length: week.length }));
  for (const event of events) {
    const span = eventSpan(event, { timeZone });
    if (!span) continue;
    const from = clockOf(span.start, { timeZone });
    const until = clockOf(span.end, { timeZone });
    const first = dayOf(from.date)!;
    const last = Math.max(dayOf(until.date)! - (until.minute === 0 ? 1 : 0), first);
    let count = 0;
    const nextId = () => {
      do count += 1;
      while (count > 1 && ids.has(`${event.id}@${count}`));
      return count === 1 ? event.id : `${event.id}@${count}`;
    };
    const long = span.end - span.start >= dayMinutes * 60_000;
    const bar = show === "bars" || span.allDay || (long && show === "both");
    for (const { first: start, length } of shown) {
      if (last < start || first >= start + length) continue;
      if (bar) {
        const track = dateOfDay(start);
        layout.bars.push({
          id: nextId(),
          event: event.id,
          track,
          start: Math.max(first - start, 0),
          end: Math.min(last + 1 - start, length),
          startsBefore: first < start,
          endsAfter: last >= start + length,
        });
        continue;
      }
      for (let day = Math.max(first, start); day <= Math.min(last, start + length - 1); day += 1) {
        const track = dateOfDay(day);
        const minute = day === first ? from.minute : 0;
        layout.timed.push({
          id: nextId(),
          event: event.id,
          track,
          start: minute,
          end: day === last && until.date === track ? Math.max(until.minute, minute) : dayMinutes,
          startsBefore: day > first,
          endsAfter: day < last,
        });
      }
    }
  }
  return layout;
};

export const shiftEvent = (
  event: ScheduledEvent,
  by: { start: number; end: number },
  unit: "minute" | "day",
  zone: Zone = {},
): EventMoveRequest | undefined => {
  const span = eventSpan(event, zone);
  if (!span) return undefined;
  const moves = by.start === by.end;
  if (span.allDay || unit === "day") {
    if (!moves && !span.allDay) return undefined;
    const day = (time: number, days: number) => dateOfDay(dayOf(clockOf(time, zone).date)! + days);
    const start = day(span.start, by.start);
    if (moves) return { event: event.id, start };
    const end = dateOfDay(dayOf(event.end)! + by.end);
    return end < start ? undefined : { event: event.id, start, end };
  }
  const shifted = (time: number, minutes: number) => {
    const { date, minute } = clockOf(time, zone);
    return timeAtMinute(date, minute + minutes);
  };
  const start = by.start === 0 ? event.start : shifted(span.start, by.start);
  if (moves) return { event: event.id, start };
  const end = by.end === 0 ? event.end : shifted(span.end, by.end);
  return readTime(end, zone)! > readTime(start, zone)!
    ? { event: event.id, start, end }
    : undefined;
};

const textOf = (locale: string | undefined, options: Intl.DateTimeFormatOptions) => {
  const shown = pickedDateFormat(locale, options);
  return {
    format: (time: number) => plainSpaces(shown.format(time)),
    formatRange: (start: number, end: number) => plainSpaces(shown.formatRange(start, end)),
  };
};

export const formatEvents = ({
  timeZone = "UTC",
  locale,
}: Zone & { locale?: string | undefined }) => {
  const format = (options: Intl.DateTimeFormatOptions) => textOf(locale, { ...options, timeZone });
  const day = { weekday: "short", day: "numeric", month: "short" } as const;
  const clock = { hour: "numeric", minute: "2-digit" } as const;
  const days = format(day);
  const times = format(clock);
  const both = format({ ...day, ...clock });
  return {
    when: (event: Pick<ScheduledEvent, "start" | "end">): string => {
      const span = eventSpan(event, { timeZone });
      if (!span) return `${event.start} – ${event.end}`;
      return span.allDay
        ? days.formatRange(span.start, span.end - 1)
        : both.formatRange(span.start, span.end);
    },
    day: (event: Pick<ScheduledEvent, "start" | "end">): string => {
      const span = eventSpan(event, { timeZone });
      return span ? days.formatRange(span.start, Math.max(span.end - 1, span.start)) : "";
    },
    clock: (event: Pick<ScheduledEvent, "start" | "end">, whole = true): string | undefined => {
      const span = eventSpan(event, { timeZone });
      if (!span || span.allDay) return undefined;
      if (!whole) return times.format(span.start);
      return clockOf(span.start, { timeZone }).date === clockOf(span.end, { timeZone }).date
        ? times.formatRange(span.start, span.end)
        : `${times.format(span.start)} – ${times.format(span.end)}`;
    },
  };
};

export const describeEvent = (
  format: ReturnType<typeof formatEvents>,
  event: Pick<ScheduledEvent, "title" | "start" | "end">,
  { byHour, owner, repeats }: { byHour: boolean; owner?: string; repeats?: string | undefined },
) => {
  const time = format.clock(event, byHour);
  const name = [event.title, time].filter(Boolean).join(" ");
  const days = byHour ? format.day(event) : format.when(event);
  return {
    time,
    label: [name, days, owner, repeats].filter((part) => part !== undefined).join(", "),
  };
};

const startOf = (value: string) => dayOf(value)! * dayMinutes * 60_000;

export const formatHours = (locale?: string): string[] => {
  const hour = textOf(locale, { hour: "numeric", timeZone: "UTC" });
  return Array.from({ length: 24 }, (_, index) => hour.format(index * 3_600_000));
};

export const formatPeriod = (
  view: SchedulerView,
  date: string,
  days: readonly string[],
  locale?: string,
) => {
  const format = (options: Intl.DateTimeFormatOptions) =>
    textOf(locale, { ...options, timeZone: "UTC" });
  if (view === "month") return format({ month: "long", year: "numeric" }).format(startOf(date));
  if (view === "day") return format({ dateStyle: "full" }).format(startOf(date));
  return format({ day: "numeric", month: "long", year: "numeric" }).formatRange(
    startOf(days[0]!),
    startOf(days.at(-1)!),
  );
};

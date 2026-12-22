import { dateOf, readTime } from "./calendar.ts";

const dayLength = 86_400_000;

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WorkCalendar {
  workdays?: readonly Weekday[] | undefined;
  holidays?: readonly string[] | undefined;
}

export interface DaySpan {
  start: number;
  end: number;
}

export interface WorkDays {
  works: (day: number) => boolean;
  onOrAfter: (day: number) => number;
  onOrBefore: (day: number) => number;
  between: (from: number, to: number) => number;
  endAfter: (start: number, length: number) => number;
}

export const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

export const dayOf = (date: string): number | undefined => {
  const time = isDate(date) ? readTime(date) : undefined;
  return time === undefined ? undefined : time / dayLength;
};

export const dateOfDay = (day: number) => dateOf(day * dayLength);

export const weekdayOf = (day: number) => ((((day + 4) % 7) + 7) % 7) as Weekday;

export const createWorkDays = ({
  workdays = [0, 1, 2, 3, 4, 5, 6],
  holidays = [],
}: WorkCalendar = {}): WorkDays => {
  const weekdays = new Set(workdays);
  const free = new Set(holidays.map(dayOf));
  if (weekdays.size === 0) throw new RangeError("A work calendar takes one weekday or more.");
  const lost = [...free].filter((day) => day !== undefined && weekdays.has(weekdayOf(day)));
  const works = (day: number) => weekdays.has(weekdayOf(day)) && !free.has(day);

  const walk = (day: number, step: 1 | -1) => {
    let at = day;
    while (!works(at)) at += step;
    return at;
  };

  const before = (day: number) => {
    const weeks = Math.floor(day / 7);
    let count = weeks * weekdays.size - lost.filter((gone) => gone! < day).length;
    for (let at = weeks * 7; at < day; at += 1) if (weekdays.has(weekdayOf(at))) count += 1;
    return count;
  };
  const between = (from: number, to: number) =>
    weekdays.size === 7 && lost.length === 0 ? to - from : before(to) - before(from);

  return {
    works,
    onOrAfter: (day) => walk(day, 1),
    onOrBefore: (day) => walk(day, -1),
    between,
    endAfter: (start, length) => {
      if (length === 0) return start;
      let short = start + length - 1;
      let end = start + (length + lost.length) * 7 + 7;
      while (end - short > 1) {
        const middle = Math.floor((short + end) / 2);
        if (between(start, middle) < length) short = middle;
        else end = middle;
      }
      return end;
    },
  };
};

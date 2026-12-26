import { weekdayOf } from "./days.ts";
import { dayOfMonth, lastDayOfMonth, monthIndex, monthOfDay } from "./month-days.ts";
import {
  dayInMonth,
  daysFrom,
  type MonthPlace,
  type RepeatPosition,
  type RepeatRule,
} from "./repeat.ts";
import type { Series } from "./series.ts";

type Placed = Extract<RepeatRule, { unit: "month" | "year" }>;

const isPlaced = (rule: RepeatRule): rule is Placed =>
  rule.unit === "month" || rule.unit === "year";

const placeIn = (rule: Placed, day: number): MonthPlace =>
  rule.nth === undefined ? { monthDay: rule.monthDay ?? dayOfMonth(day) } : rule;

export const matches = (rule: RepeatRule, first: number, day: number) => {
  if (rule.unit === "day") return true;
  if (rule.unit === "week")
    return (rule.weekdays?.length ? rule.weekdays : [weekdayOf(first)]).includes(weekdayOf(day));
  return (
    (rule.unit === "month" || (rule.month ?? monthOfDay(first)) === monthOfDay(day)) &&
    dayInMonth(monthIndex(day), placeIn(rule, first)).includes(day)
  );
};

export const spellOut = (rule: RepeatRule, day: number): RepeatRule => {
  if (rule.unit === "week")
    return { ...rule, weekdays: rule.weekdays?.length ? rule.weekdays : [weekdayOf(day)] };
  if (!isPlaced(rule)) return rule;
  return {
    ...rule,
    ...placeIn(rule, day),
    ...(rule.unit === "year" && { month: rule.month ?? monthOfDay(day) }),
  } as RepeatRule;
};

export const followDay = (
  rule: RepeatRule,
  first: number,
  from: number,
  to: number,
): RepeatRule => {
  if (from === to || !matches(rule, first, from)) return rule;
  if (rule.unit === "week") {
    if (!rule.weekdays?.length) return rule;
    const weekdays = rule.weekdays.map((day) => (day === weekdayOf(from) ? weekdayOf(to) : day));
    return { ...rule, weekdays: [...new Set(weekdays)] };
  }
  if (!isPlaced(rule)) return rule;
  const left = lastDayOfMonth(to) - to;
  const position = Math.ceil(dayOfMonth(to) / 7);
  const place: MonthPlace =
    rule.nth !== undefined
      ? {
          nth: (rule.nth === -1 && left < 7) || position > 4 ? -1 : (position as RepeatPosition),
          weekday: weekdayOf(to),
        }
      : rule.monthDay === undefined
        ? {}
        : { monthDay: rule.monthDay === -1 && left === 0 ? -1 : dayOfMonth(to) };
  return {
    ...rule,
    ...place,
    ...(rule.unit === "year" && rule.month !== undefined && { month: monthOfDay(to) }),
  } as RepeatRule;
};

const endless = ({ count: _count, until: _until, ...rest }: RepeatRule) => rest as RepeatRule;

export const dayAfter = (rule: RepeatRule, first: number, day: number) =>
  daysFrom(endless(rule), first, day + 1).next().value ?? undefined;

const shortDay = (rule: Placed, day: number) => {
  const { monthDay = 0 } = placeIn(rule, day);
  if (rule.unit === "year" && (monthDay !== 29 || monthOfDay(day) !== 2)) return 0;
  return monthDay > 28 ? monthDay : 0;
};

const skipsOtherMonths = (rule: Placed, first: number, from: number, to: number) => {
  const next = followDay(rule, first, from, to) as Placed;
  return shortDay({ ...rule, ...placeIn(rule, first) } as Placed, from) !== shortDay(next, to);
};

export const keepsOthers = (rule: RepeatRule, first: number, from: number, to: number) => {
  if (from === to) return true;
  const isOwn = matches(rule, first, from);
  if (isOwn && isPlaced(rule)) return !skipsOtherMonths(rule, first, from, to);
  if (isOwn && (rule.unit !== "week" || (rule.weekdays?.length ?? 0) < 2)) return true;
  const next = followDay(rule, first, from, to);
  return (
    (rule.unit !== "week" || (next as typeof rule).weekdays?.length === rule.weekdays?.length) &&
    dayAfter(rule, first, from) === dayAfter(next, to, to)
  );
};

export const shiftDay = (rule: RepeatRule, first: number, from: number, to: number) => {
  if (from === to || !matches(rule, first, from)) return (day: number) => day;
  if (!isPlaced(rule))
    return (day: number) =>
      rule.unit === "day" || weekdayOf(day) === weekdayOf(from) ? day + to - from : day;
  const place = placeIn(followDay(rule, first, from, to) as Placed, to);
  const months = monthIndex(to) - monthIndex(from);
  return (day: number) => dayInMonth(monthIndex(day) + months, place)[0];
};

const longestStep = { day: 1, week: 7, month: 62, year: 366 } as const;

export const untilAfterShift = (
  { rule, first }: Series,
  until: number,
  shift: (day: number) => number | undefined,
) => {
  const days = daysFrom(endless(rule), first, until - rule.every * longestStep[rule.unit]);
  let last: number | undefined;
  for (const day of days) {
    if (day > until) {
      const moved = last === undefined ? undefined : shift(last);
      const next = shift(day);
      return moved === undefined || (moved <= until && (next === undefined || next > until))
        ? until
        : moved;
    }
    last = day;
  }
  return until;
};

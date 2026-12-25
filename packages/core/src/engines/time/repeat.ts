import { dateFormat } from "../../date-format.ts";
import type { repeatMessages } from "../../messages/repeat.ts";
import type { TranslateGroup } from "../../translate.ts";
import { isLocal, readTime, writeTime, type TimeCalendar } from "./calendar.ts";
import { dateOfDay, dayOf, isDate, weekdayOf, type Weekday } from "./days.ts";
import {
  dayOfMonth,
  inWeekOrder,
  lastRepeatDay,
  lengthOfMonth,
  modulo,
  monthIndex,
  monthOfDay,
  nameDate,
  nameMonth,
  nameWeekday,
  startOfMonth,
} from "./month-days.ts";

type Zone = Pick<TimeCalendar, "timeZone">;

export type RepeatEnd =
  | { count?: never; until?: never }
  | { count: number; until?: never }
  | { until: string; count?: never };

export const repeatPositions = [1, 2, 3, 4, -1] as const;

export type RepeatPosition = (typeof repeatPositions)[number];

export type MonthPlace =
  | { monthDay?: number; nth?: never; weekday?: never }
  | { nth: RepeatPosition; weekday: Weekday; monthDay?: never };

export type YearPlace =
  | { month?: never; monthDay?: never; nth?: never; weekday?: never }
  | ({ month: number } & MonthPlace);

export const repeatUnits = ["day", "week", "month", "year"] as const;

export type RepeatUnit = (typeof repeatUnits)[number];

export type RepeatRule = RepeatEnd & { every: number } & (
    | { unit: "day" }
    | { unit: "week"; weekdays?: readonly Weekday[]; weekStartsOn?: Weekday }
    | ({ unit: "month" } & MonthPlace)
    | ({ unit: "year" } & YearPlace)
  );

export interface RepeatStart {
  start?: string | undefined;
  timeZone?: string | undefined;
}

export interface RepeatingEvent {
  start: string;
  repeat?: string;
  except?: readonly string[];
  timeZone?: string;
}

const codes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

const frequencies: Record<string, RepeatUnit> = {
  DAILY: "day",
  WEEKLY: "week",
  MONTHLY: "month",
  YEARLY: "year",
};

const wholeNumber = (text: string | undefined) =>
  text !== undefined && /^\d{1,15}$/.test(text) && Number(text) > 0 ? Number(text) : undefined;

const weekdayAt = (code: string | undefined) => {
  const at = codes.findIndex((known) => known === code);
  return at < 0 ? undefined : (at as Weekday);
};

const readUntil = (text: string) => {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})Z)?$/.exec(text);
  if (!match) return undefined;
  const [, year, month, day, hours, minutes, seconds] = match;
  const until = `${year}-${month}-${day}${hours ? `T${hours}:${minutes}:${seconds}Z` : ""}`;
  return readTime(until) === undefined ? undefined : until;
};

const readEnd = (count: string | undefined, until: string | undefined): RepeatEnd | undefined => {
  if (count === undefined && until === undefined) return {};
  if (until === undefined) {
    const times = wholeNumber(count);
    return times === undefined ? undefined : { count: times };
  }
  const last = count === undefined ? readUntil(until) : undefined;
  return last === undefined ? undefined : { until: last };
};

const readPlace = (
  monthDay: string | undefined,
  weekday: string | undefined,
): MonthPlace | undefined => {
  if (monthDay !== undefined) {
    const day = /^(?:\+?\d{1,2}|-1)$/.test(monthDay) ? Number(monthDay) : 0;
    return weekday === undefined && day !== 0 && day <= 31 ? { monthDay: day } : undefined;
  }
  if (weekday === undefined) return {};
  const match = /^(\+?[1-4]|-1)([A-Z]{2})$/.exec(weekday);
  const named = weekdayAt(match?.[2]);
  return match && named !== undefined
    ? { nth: Number(match[1]) as RepeatPosition, weekday: named }
    : undefined;
};

const readParts = (
  unit: RepeatUnit,
  parts: ReadonlyMap<string, string>,
  weekStartsOn: Weekday | undefined,
) => {
  const [month, monthDay, weekday] = ["BYMONTH", "BYMONTHDAY", "BYDAY"].map((name) =>
    parts.get(name),
  );
  if (unit === "day")
    return month === undefined && monthDay === undefined && weekday === undefined
      ? { unit }
      : undefined;
  if (unit === "week") {
    if (month !== undefined || monthDay !== undefined) return undefined;
    const weekdays = weekday?.split(",").map(weekdayAt);
    if (weekdays?.includes(undefined)) return undefined;
    return {
      unit,
      ...(weekdays && { weekdays: [...new Set(weekdays as Weekday[])] }),
      ...(weekStartsOn !== undefined && { weekStartsOn }),
    };
  }
  const place = readPlace(monthDay, weekday);
  if (!place) return undefined;
  if (unit === "month") return month === undefined ? { unit, ...place } : undefined;
  if (month === undefined)
    return place.monthDay === undefined && place.nth === undefined ? { unit } : undefined;
  const named = wholeNumber(month);
  if (named === undefined || named > 12 || (place.monthDay ?? 1) > lengthOfMonth(named))
    return undefined;
  return { unit, month: named, ...place };
};

const partNames = new Set([
  "FREQ",
  "INTERVAL",
  "COUNT",
  "UNTIL",
  "WKST",
  "BYMONTH",
  "BYMONTHDAY",
  "BYDAY",
]);

export const readRepeat = (text: string): RepeatRule | undefined => {
  const entries = text
    .toUpperCase()
    .split(";")
    .map((part) => part.split("=") as [string, string]);
  const parts = new Map(entries);
  if (
    parts.size !== entries.length ||
    entries.some((entry) => entry.length !== 2 || !partNames.has(entry[0]))
  )
    return undefined;
  const unit = frequencies[parts.get("FREQ") ?? ""];
  const every = wholeNumber(parts.get("INTERVAL") ?? "1");
  const end = readEnd(parts.get("COUNT"), parts.get("UNTIL"));
  const weekStartsOn = weekdayAt(parts.get("WKST"));
  if (!unit || !every || !end || (parts.has("WKST") && weekStartsOn === undefined))
    return undefined;
  const rest = readParts(unit, parts, weekStartsOn);
  return rest && ({ ...rest, every, ...end } as RepeatRule);
};

interface FirstStart {
  day: number;
  clock: string;
  zone: Zone;
}

const firstStart = (start: string, zone: Zone, clockZone: Zone): FirstStart | undefined => {
  const time = readTime(start, zone);
  if (time === undefined) return undefined;
  const keepsClock = isDate(start) || (isLocal(start) && zone.timeZone === clockZone.timeZone);
  const wall = keepsClock ? start : writeTime(time, "", clockZone);
  return { day: dayOf(wall.slice(0, 10))!, clock: wall.slice(10), zone: clockZone };
};

const firstOf = ({ start, timeZone }: RepeatStart) =>
  start === undefined ? undefined : firstStart(start, { timeZone }, { timeZone });

export const firstDayOf = (from: RepeatStart): number | undefined => firstOf(from)?.day;

const timeOn = (day: number, { clock, zone }: FirstStart) =>
  readTime(`${dateOfDay(day)}${clock}`, zone)!;

const lastDayUntil = (until: string, zone: Zone, first?: FirstStart): number => {
  if (isDate(until)) return dayOf(until)!;
  if (first?.clock === "") return dayOf(until.slice(0, 10))!;
  const limit = readTime(until)!;
  const day = dayOf(writeTime(limit, "", zone).slice(0, 10)) ?? lastRepeatDay;
  return first && timeOn(day, first) > limit ? day - 1 : day;
};

export const repeatUntil = (rule: RepeatRule, from: RepeatStart = {}): string | undefined =>
  rule.until === undefined
    ? undefined
    : dateOfDay(lastDayUntil(rule.until, { timeZone: from.timeZone }, firstOf(from)));

const compact = (time: string) => time.replaceAll(/[-:]/g, "");

const writeUntil = (until: string, { start, timeZone }: RepeatStart) => {
  if (!isDate(until)) return compact(start && isDate(start) ? until.slice(0, 10) : until);
  if (!start || isDate(start)) return compact(until);
  const end = readTime(dateOfDay(dayOf(until)! + 1), { timeZone })! - 1000;
  return `${compact(new Date(end).toISOString().slice(0, 19))}Z`;
};

const writePlace = ({ monthDay, nth, weekday }: MonthPlace) =>
  nth === undefined
    ? monthDay !== undefined && `BYMONTHDAY=${monthDay}`
    : `BYDAY=${nth}${codes[weekday!]}`;

const writeWeek = ({
  every,
  weekdays,
  weekStartsOn = 1,
}: Extract<RepeatRule, { unit: "week" }>) => [
  weekdays && weekdays.length > 0 && `BYDAY=${weekdays.map((day) => codes[day]).join(",")}`,
  every > 1 && weekStartsOn !== 1 && `WKST=${codes[weekStartsOn]}`,
];

export const writeRepeat = (rule: RepeatRule, like: RepeatStart = {}): string =>
  [
    `FREQ=${Object.keys(frequencies).find((name) => frequencies[name] === rule.unit)!}`,
    rule.every > 1 && `INTERVAL=${rule.every}`,
    ...(rule.unit === "week" ? writeWeek(rule) : []),
    ...(rule.unit === "month" ? [writePlace(rule)] : []),
    ...(rule.unit === "year" && rule.month !== undefined
      ? [`BYMONTH=${rule.month}`, writePlace(rule)]
      : []),
    rule.count !== undefined && `COUNT=${rule.count}`,
    rule.until !== undefined && `UNTIL=${writeUntil(rule.until, like)}`,
  ]
    .filter(Boolean)
    .join(";");

interface Pattern {
  periodOf: (day: number) => number;
  startOf: (period: number) => number;
  days: (period: number) => number[];
}

const dayInMonth = (index: number, { monthDay, nth, weekday }: MonthPlace): number[] => {
  const first = startOfMonth(index);
  const last = startOfMonth(index + 1) - 1;
  if (nth === -1) return [last - modulo(weekdayOf(last) - weekday, 7)];
  if (nth !== undefined) return [first + modulo(weekday - weekdayOf(first), 7) + (nth - 1) * 7];
  const day = monthDay === -1 ? last : first + monthDay! - 1;
  return day > last ? [] : [day];
};

const patternOf = (rule: RepeatRule, start: number): Pattern => {
  if (rule.unit === "day" || rule.unit === "week") {
    const size = rule.every * (rule.unit === "week" ? 7 : 1);
    const { weekdays, weekStartsOn = 1 } =
      rule.unit === "week" ? rule : { weekdays: undefined, weekStartsOn: weekdayOf(start) };
    const base = start - modulo(weekdayOf(start) - weekStartsOn, 7);
    const offsets = (weekdays?.length ? weekdays : [weekdayOf(start)])
      .map((weekday) => modulo(weekday - weekStartsOn, 7))
      .toSorted((one, other) => one - other);
    const startOf = (period: number) => base + period * size;
    return {
      periodOf: (day) => Math.floor((day - base) / size),
      startOf,
      days: (period) => offsets.map((offset) => startOf(period) + offset),
    };
  }
  const months = rule.every * (rule.unit === "year" ? 12 : 1);
  const index = monthIndex(start);
  const base =
    rule.unit === "year" && rule.month !== undefined
      ? index - modulo(index, 12) + rule.month - 1
      : index;
  const place = rule.nth === undefined ? { monthDay: rule.monthDay ?? dayOfMonth(start) } : rule;
  return {
    periodOf: (day) => Math.floor((monthIndex(day) - base) / months),
    startOf: (period) => startOfMonth(base + period * months),
    days: (period) => dayInMonth(base + period * months, place),
  };
};

function* daysFrom(rule: RepeatRule, start: number, from: number): Generator<number> {
  if (start >= from) yield start;
  const { periodOf, startOf, days } = patternOf(rule, start);
  const last = rule.until === undefined ? lastRepeatDay : dayOf(rule.until.slice(0, 10))!;
  let left = (rule.count ?? Infinity) - 1;
  let period = rule.count === undefined ? Math.max(periodOf(from), 0) : 0;
  for (; startOf(period) <= last; period += 1)
    for (const day of days(period)) {
      if (day <= start) continue;
      if (left <= 0 || day > last) return;
      left -= 1;
      if (day >= from) yield day;
    }
}

export const repeatDays = (
  rule: RepeatRule,
  start: number,
  range: { from: number; to: number },
): number[] => {
  const found: number[] = [];
  for (const day of daysFrom(rule, start, range.from)) {
    if (day > range.to) break;
    found.push(day);
  }
  return found;
};

export const nextStarts = (
  event: RepeatingEvent,
  after: string,
  count: number,
  zone: Zone = {},
): string[] => {
  const clockZone = {
    timeZone: event.timeZone ?? (isLocal(event.start) ? zone.timeZone : undefined),
  };
  const first = firstStart(event.start, zone, clockZone);
  const since = readTime(after, zone);
  if (!first || since === undefined) return [];
  const excepted = new Set(event.except?.map((start) => readTime(start, zone)));
  const rule = event.repeat === undefined ? undefined : readRepeat(event.repeat);
  const ending =
    rule?.until === undefined
      ? rule
      : { ...rule, until: dateOfDay(lastDayUntil(rule.until, clockZone, first)) };
  const from = dayOf(writeTime(since, "", clockZone).slice(0, 10))! - 1;
  const starts: string[] = [];
  for (const day of ending ? daysFrom(ending, first.day, from) : [first.day]) {
    if (starts.length >= count) break;
    const time = day === first.day ? readTime(event.start, zone)! : timeOn(day, first);
    if (time <= since || excepted.has(time)) continue;
    starts.push(day === first.day ? event.start : writeTime(time, event.start, zone));
  }
  return starts;
};

export const describeRepeat = (
  rule: RepeatRule,
  t: TranslateGroup<typeof repeatMessages>,
  { locale, start, timeZone }: RepeatStart & { locale?: string | undefined } = {},
): string => {
  const first = firstDayOf({ start, timeZone });
  const every =
    rule.every === 1 ? t(`repeat.${rule.unit}`) : t(`repeat.${rule.unit}s`, { count: rule.every });

  const describePlace = (place: MonthPlace, month?: number) => {
    const monthDay = place.monthDay ?? (first === undefined ? undefined : dayOfMonth(first));
    if (place.nth !== undefined) {
      const weekday = nameWeekday(place.weekday, locale);
      return month === undefined
        ? t(`repeat.on${place.nth}`, { every, weekday })
        : t(`repeat.on${place.nth}Of`, { every, weekday, month: nameMonth(month, locale) });
    }
    if (month === undefined) {
      if (monthDay === undefined) return every;
      return monthDay === -1
        ? t("repeat.onLastDay", { every })
        : t("repeat.onDay", { every, day: monthDay });
    }
    if (monthDay === undefined || monthDay > lengthOfMonth(month))
      return t("repeat.in", { every, month: nameMonth(month, locale) });
    return monthDay === -1
      ? t("repeat.onLastDayOf", { every, month: nameMonth(month, locale) })
      : t("repeat.on", { every, days: nameDate(month, monthDay, locale) });
  };

  const describeDays = () => {
    if (rule.unit === "day") return every;
    if (rule.unit === "month") return describePlace(rule);
    if (rule.unit === "year") {
      const month = rule.month ?? (first === undefined ? undefined : monthOfDay(first));
      return month === undefined ? every : describePlace(rule, month);
    }
    const weekdays = rule.weekdays?.length
      ? rule.weekdays
      : first === undefined
        ? []
        : [weekdayOf(first)];
    if (weekdays.length === 0) return every;
    const names = inWeekOrder(weekdays, rule.weekStartsOn).map((day) => nameWeekday(day, locale));
    const days = new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
    return t("repeat.on", { every, days });
  };

  const days = describeDays();
  if (rule.count !== undefined) return t("repeat.times", { rule: days, count: rule.count });
  const until = repeatUntil(rule, { start, timeZone });
  return until === undefined
    ? days
    : t("repeat.until", {
        rule: days,
        date: dateFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(readTime(until)),
      });
};

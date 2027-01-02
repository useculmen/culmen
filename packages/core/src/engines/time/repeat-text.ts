import { pickedDateFormat } from "../../date-format.ts";
import type { repeatMessages } from "../../messages/repeat.ts";
import type { TranslateGroup } from "../../translate.ts";
import { isLocal, readTime } from "./calendar.ts";
import { dateOfDay, dayOf, isDate, weekdayOf } from "./days.ts";
import { dayOfMonth, lastRepeatDay, lengthOfMonth, monthOfDay } from "./month-days.ts";
import { inWeekOrder, nameDate, nameMonth, nameWeekday } from "./month-names.ts";
import {
  codes,
  firstStart,
  frequencies,
  lastDayUntil,
  type MonthPlace,
  type RepeatRule,
  type RepeatStart,
} from "./repeat.ts";

const firstOf = ({ start, timeZone }: RepeatStart) =>
  start === undefined ? undefined : firstStart(start, { timeZone }, { timeZone });

export const firstDayOf = (from: RepeatStart): number | undefined => firstOf(from)?.day;

export const repeatUntil = (rule: RepeatRule, from: RepeatStart = {}): string | undefined =>
  rule.until === undefined
    ? undefined
    : dateOfDay(lastDayUntil(rule.until, { timeZone: from.timeZone }, firstOf(from)));

const compact = (time: string) => time.replaceAll(/[-:]/g, "");

const writeUntil = (until: string, { start, timeZone }: RepeatStart) => {
  if (!isDate(until)) return compact(start && isDate(start) ? until.slice(0, 10) : until);
  if (!start || isDate(start) || (isLocal(start) && timeZone === undefined)) return compact(until);
  const next = dayOf(until)! + 1;
  const end =
    next > lastRepeatDay
      ? readTime(`${until}T23:59:59Z`)!
      : readTime(dateOfDay(next), { timeZone })! - 1000;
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
        date: pickedDateFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
          readTime(until),
        ),
      });
};

import type { repeatFieldMessages } from "../../messages/repeat-field.ts";
import type { TranslateGroup } from "../../translate.ts";
import { isLocal } from "./calendar.ts";
import { dateOfDay, dayOf, weekdayOf, type Weekday } from "./days.ts";
import {
  dayOfMonth,
  lastDayOfMonth,
  lastRepeatDay,
  lengthOfMonth,
  monthOfDay,
} from "./month-days.ts";
import { inWeekOrder, nameDate, nameMonth, nameWeekday } from "./month-names.ts";
import { firstDayOf, repeatUntil, writeRepeat } from "./repeat-text.ts";
import {
  readRepeat,
  repeatDays,
  repeatUnits,
  type MonthPlace,
  type RepeatEnd,
  type RepeatPosition,
  type RepeatRule,
  type RepeatStart,
  type RepeatUnit,
} from "./repeat.ts";

export type RepeatChoice = "" | RepeatUnit | "custom";

export const repeatEndings = ["never", "date", "count"] as const;

export type RepeatEnding = (typeof repeatEndings)[number];

export interface RepeatSetting extends RepeatStart {
  weekStartsOn: Weekday;
  today: string | undefined;
}

export interface RepeatOption {
  value: string;
  label: string;
}

type Words = TranslateGroup<typeof repeatFieldMessages>;

const usualCount = 10;

export const repeatZone = ({ start, timeZone }: RepeatStart, ownZone: string): string =>
  timeZone ?? (!start || isLocal(start) ? ownZone : "UTC");

export const firstRepeatDate = (setting: RepeatStart): string | undefined => {
  const first = firstDayOf(setting);
  return first === undefined ? undefined : dateOfDay(first);
};

const seedOf = (setting: RepeatSetting) =>
  firstDayOf(setting) ?? dayOf(setting.today ?? dateOfDay(Math.floor(Date.now() / 86_400_000)))!;

export const repeatChoiceOf = (value: string | null): RepeatChoice =>
  value === null ? "" : (readRepeat(value)?.unit ?? "custom");

export const repeatChoices = (value: string | null, isRequired: boolean, t: Words) =>
  [
    ...(isRequired ? [] : [{ value: "", label: t("repeatField.none") }]),
    ...repeatUnits.map((unit) => ({ value: unit, label: t(`repeatField.${unit}`) })),
    ...(repeatChoiceOf(value) === "custom"
      ? [{ value: "custom", label: t("repeatField.custom") }]
      : []),
  ] satisfies RepeatOption[];

const endOf = ({ count, until }: RepeatRule): RepeatEnd =>
  count !== undefined ? { count } : until !== undefined ? { until } : {};

const withoutEnd = (rule: RepeatRule) => {
  const { count: _count, until: _until, ...rest } = rule;
  return rest as RepeatRule;
};

const shorten = (rule: RepeatRule, first: number | undefined): RepeatRule => {
  if (first === undefined || rule.unit === "day") return rule;
  if (rule.unit === "week") {
    const { weekdays, ...rest } = rule;
    return weekdays?.length === 1 && weekdays[0] === weekdayOf(first) ? rest : rule;
  }
  if (rule.nth !== undefined || (rule.monthDay ?? dayOfMonth(first)) !== dayOfMonth(first))
    return rule;
  const { monthDay: _, ...rest } = rule;
  if (rest.unit === "month") return rest as RepeatRule;
  const { month, ...yearly } = rest;
  return (month === undefined || month === monthOfDay(first) ? yearly : rest) as RepeatRule;
};

const write = (rule: RepeatRule, setting: RepeatSetting) =>
  writeRepeat(shorten(rule, firstDayOf(setting)), setting);

export const pickRepeat = (
  value: string | null,
  choice: RepeatChoice,
  setting: RepeatSetting,
): string | null => {
  if (choice === "") return null;
  if (choice === "custom") return value;
  const rule = value === null ? undefined : readRepeat(value);
  if (rule?.unit === choice) return value;
  const seed = seedOf(setting);
  const kept = { every: rule?.every ?? 1, ...(rule && endOf(rule)) };
  const place = { monthDay: dayOfMonth(seed) };
  const { weekStartsOn } = setting;
  const parts = {
    day: {},
    week: { weekdays: [weekdayOf(seed)], weekStartsOn },
    month: place,
    year: { ...place, month: monthOfDay(seed) },
  }[choice];
  return write({ unit: choice, ...parts, ...kept } as RepeatRule, setting);
};

export const setRepeatEvery = (rule: RepeatRule, every: number, setting: RepeatSetting) =>
  write(
    rule.unit === "week" && rule.every === 1
      ? { ...rule, every, weekStartsOn: setting.weekStartsOn }
      : { ...rule, every },
    setting,
  );

export const mostRepeats = (now: number, usual: 99 | 999) => Math.max(now, usual);

export const repeatWeekdays = (weekStartsOn: Weekday, locale: string | undefined) =>
  inWeekOrder([0, 1, 2, 3, 4, 5, 6], weekStartsOn).map((weekday) => ({
    value: String(weekday),
    label: nameWeekday(weekday, locale, "short"),
    name: nameWeekday(weekday, locale),
  }));

export const pressedWeekdays = (rule: RepeatRule, setting: RepeatStart): string[] => {
  if (rule.unit !== "week") return [];
  const first = firstDayOf(setting);
  const own = first === undefined ? [] : [weekdayOf(first)];
  return (rule.weekdays?.length ? rule.weekdays : own).map(String);
};

export const setRepeatWeekdays = (
  rule: RepeatRule,
  pressed: readonly string[],
  setting: RepeatSetting,
) =>
  write(
    {
      ...rule,
      unit: "week",
      weekdays: inWeekOrder(
        pressed.map((weekday) => Number(weekday) as Weekday),
        setting.weekStartsOn,
      ),
    } as RepeatRule,
    setting,
  );

type PlacedRule = Extract<RepeatRule, { unit: "month" | "year" }>;

const isPlaced = (rule: RepeatRule): rule is PlacedRule =>
  rule.unit === "month" || rule.unit === "year";

const placeRule = (unit: "month" | "year", place: MonthPlace, month: number | undefined) =>
  ({ unit, every: 1, ...place, ...(unit === "year" && { month }) }) as PlacedRule;

const ownPlace = (rule: PlacedRule, setting: RepeatStart): PlacedRule => {
  const first = firstDayOf(setting);
  const month = rule.unit === "year" ? (rule.month ?? (first && monthOfDay(first))) : undefined;
  const place: MonthPlace =
    rule.nth === undefined
      ? {
          ...((rule.monthDay ?? first) !== undefined && {
            monthDay: rule.monthDay ?? dayOfMonth(first!),
          }),
        }
      : { nth: rule.nth, weekday: rule.weekday };
  return placeRule(rule.unit, place, month);
};

const placesOn = (day: number): MonthPlace[] => {
  const at = dayOfMonth(day);
  const weekday = weekdayOf(day);
  const nth = Math.ceil(at / 7) as RepeatPosition;
  const left = lastDayOfMonth(day) - day;
  return [
    { monthDay: at },
    ...(nth <= 4 ? [{ nth, weekday }] : []),
    ...(left < 7 ? [{ nth: -1 as const, weekday }] : []),
    ...(left === 0 ? [{ monthDay: -1 }] : []),
  ];
};

const namePlace = (rule: PlacedRule, t: Words, locale: string | undefined) => {
  const month = rule.unit === "year" ? rule.month : undefined;
  if (rule.unit === "year" && month === undefined) return t("repeatField.startDay");
  if (rule.nth !== undefined) {
    const weekday = nameWeekday(rule.weekday, locale);
    return month === undefined
      ? t(`repeatField.on${rule.nth}`, { weekday })
      : t(`repeatField.on${rule.nth}Of`, { weekday, month: nameMonth(month, locale) });
  }
  const { monthDay } = rule;
  if (month === undefined) {
    if (monthDay === undefined) return t("repeatField.startDay");
    return monthDay === -1 ? t("repeatField.onLastDay") : t("repeatField.onDay", { day: monthDay });
  }
  if (monthDay === undefined || monthDay > lengthOfMonth(month)) return nameMonth(month, locale);
  return monthDay === -1
    ? t("repeatField.onLastDayOf", { month: nameMonth(month, locale) })
    : nameDate(month, monthDay, locale);
};

export const repeatPlaces = (
  rule: RepeatRule,
  setting: RepeatSetting,
  t: Words,
  locale: string | undefined,
): { value: string; items: RepeatOption[] } | undefined => {
  if (!isPlaced(rule)) return undefined;
  const { unit } = rule;
  const day =
    firstDayOf(setting) ?? (setting.today === undefined ? undefined : dayOf(setting.today));
  const own = ownPlace(rule, setting);
  const offered =
    day === undefined ? [] : placesOn(day).map((place) => placeRule(unit, place, monthOfDay(day)));
  const value = writeRepeat(own);
  const items = offered.map((place) => ({
    value: writeRepeat(place),
    label: namePlace(place, t, locale),
  }));
  return {
    value,
    items: items.some((item) => item.value === value)
      ? items
      : [{ value, label: namePlace(own, t, locale) }, ...items],
  };
};

export const setRepeatPlace = (rule: RepeatRule, place: string, setting: RepeatSetting) =>
  write({ ...readRepeat(place)!, every: rule.every, ...endOf(rule) } as RepeatRule, setting);

export const repeatEndingOf = ({ count, until }: RepeatRule): RepeatEnding =>
  count !== undefined ? "count" : until !== undefined ? "date" : "never";

export const setRepeatEnd = (rule: RepeatRule, end: RepeatEnd, setting: RepeatSetting) =>
  write({ ...withoutEnd(rule), ...end } as RepeatRule, setting);

export const pickRepeatEnding = (
  rule: RepeatRule,
  ending: RepeatEnding,
  setting: RepeatSetting,
): string => {
  if (ending === "never") return setRepeatEnd(rule, {}, setting);
  const seed = seedOf(setting);
  const until = repeatUntil(rule, setting);
  const counted = {
    ...withoutEnd(rule),
    ...(until === undefined ? { count: rule.count ?? usualCount } : { until }),
  } as RepeatRule;
  const days = repeatDays(counted, seed, { from: seed, to: lastRepeatDay });
  return setRepeatEnd(
    rule,
    ending === "count" ? { count: days.length } : { until: dateOfDay(days.at(-1)!) },
    setting,
  );
};

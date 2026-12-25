import { dateFormat } from "../../date-format.ts";
import { dayOf, type Weekday } from "./days.ts";

const dayLength = 86_400_000;

export const modulo = (value: number, size: number) => ((value % size) + size) % size;

export const monthIndex = (day: number) => {
  const date = new Date(day * dayLength);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
};

export const startOfMonth = (index: number) => Date.UTC(0, index - 1900 * 12) / dayLength;

export const lastDayOfMonth = (day: number) => startOfMonth(monthIndex(day) + 1) - 1;

export const dayOfMonth = (day: number) => day - startOfMonth(monthIndex(day)) + 1;

export const monthOfDay = (day: number) => modulo(monthIndex(day), 12) + 1;

export const lengthOfMonth = (month: number) => new Date(Date.UTC(2000, month, 0)).getUTCDate();

export const lastRepeatDay = dayOf("9999-12-31")!;

export const nameWeekday = (
  weekday: Weekday,
  locale?: string,
  style: "long" | "short" = "long",
): string =>
  dateFormat(locale, { weekday: style, timeZone: "UTC" }).format(((weekday + 3) % 7) * dayLength);

export const nameMonth = (month: number, locale?: string): string =>
  dateFormat(locale, { month: "long", timeZone: "UTC" }).format(Date.UTC(2000, month - 1));

export const nameDate = (month: number, day: number, locale?: string) =>
  dateFormat(locale, { month: "long", day: "numeric", timeZone: "UTC" }).format(
    Date.UTC(2000, month - 1, day),
  );

export const inWeekOrder = (weekdays: readonly Weekday[], weekStartsOn: Weekday = 1) =>
  weekdays.toSorted(
    (one, other) => modulo(one - weekStartsOn, 7) - modulo(other - weekStartsOn, 7),
  );

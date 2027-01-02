import { pickedDateFormat } from "../../date-format.ts";
import type { Weekday } from "./days.ts";
import { modulo } from "./month-days.ts";

const dayLength = 86_400_000;

export const nameWeekday = (
  weekday: Weekday,
  locale?: string,
  style: "long" | "short" = "long",
): string =>
  pickedDateFormat(locale, { weekday: style, timeZone: "UTC" }).format(
    ((weekday + 3) % 7) * dayLength,
  );

export const nameMonth = (month: number, locale?: string): string =>
  pickedDateFormat(locale, { month: "long", timeZone: "UTC" }).format(Date.UTC(2000, month - 1));

export const nameDate = (month: number, day: number, locale?: string) =>
  pickedDateFormat(locale, { month: "long", day: "numeric", timeZone: "UTC" }).format(
    Date.UTC(2000, month - 1, day),
  );

export const inWeekOrder = (weekdays: readonly Weekday[], weekStartsOn: Weekday = 1) =>
  weekdays.toSorted(
    (one, other) => modulo(one - weekStartsOn, 7) - modulo(other - weekStartsOn, 7),
  );

import { keptByOptions } from "./intl-format.ts";

export const dateFormat = keptByOptions(
  (locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options),
);

const gregorianMonths = new Set(["gregory", "iso8601", "buddhist", "japanese", "roc"]);

export const pickedDateFormat = (
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat => {
  const format = dateFormat(locale, options);
  return gregorianMonths.has(format.resolvedOptions().calendar)
    ? format
    : dateFormat(locale, { ...options, calendar: "gregory" });
};

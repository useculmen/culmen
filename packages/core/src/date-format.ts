import { keptByOptions } from "./intl-format.ts";

export const dateFormat = keptByOptions(
  (locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options),
);

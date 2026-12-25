import { dateFormat } from "./date-format.ts";
import { formatDay } from "./message-feed.ts";

export type DateStyle = "date" | "date-long" | "time" | "date-time" | "day" | "relative";

export interface FormatDateOptions {
  locale?: string | undefined;
  timeZone?: string | undefined;
  now?: number | undefined;
}

export type NumberStyle =
  | "number"
  | "compact"
  | "percent"
  | { readonly currency: string }
  | { readonly unit: string };

const cached = <T>(create: (locale: string | undefined, options: never) => T) => {
  const made = new Map<string, T>();
  return <O>(locale: string | undefined, options: O): T => {
    const key = JSON.stringify([locale, options]);
    const known = made.get(key) ?? create(locale, options as never);
    made.set(key, known);
    return known;
  };
};

const numberFormat = cached(
  (locale, options: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options),
);
const relativeFormat = cached(
  (locale, options: Intl.RelativeTimeFormatOptions) => new Intl.RelativeTimeFormat(locale, options),
);
const listFormat = cached(
  (locale, options: Intl.ListFormatOptions) => new Intl.ListFormat(locale, options),
);

const calendarText = /^\d{4}-\d{2}-\d{2}$/;

interface ReadDate {
  date: Date;
  day: string | undefined;
}

const readDate = (value: string | number | Date): ReadDate | undefined => {
  const day = typeof value === "string" && calendarText.test(value) ? value : undefined;
  const date = new Date(day === undefined ? value : `${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return undefined;
  if (day !== undefined && !date.toISOString().startsWith(day)) return undefined;
  return { date, day };
};

const dayIn = (date: Date, timeZone: string | undefined) => {
  const parts = Object.fromEntries(
    dateFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  const year = parts["year"]!;
  const isoYear = year.length > 4 ? `+${year.padStart(6, "0")}` : year.padStart(4, "0");
  return `${isoYear}-${parts["month"]}-${parts["day"]}`;
};

const styles = {
  date: { dateStyle: "medium" },
  "date-long": { dateStyle: "long" },
  time: { timeStyle: "short" },
  "date-time": { dateStyle: "medium", timeStyle: "short" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const dayLength = 86_400_000;

const noon = (day: string) => `${day}T12:00:00`;

const distanceOf = (
  { date, day }: ReadDate,
  now: number,
  timeZone: string | undefined,
): [number, Intl.RelativeTimeFormatUnit] => {
  const seconds = (date.getTime() - now) / 1000;
  if (day === undefined) {
    const size = Math.abs(seconds);
    if (size < 60) return [0, "second"];
    if (size < 3600) return [Math.trunc(seconds / 60), "minute"];
    if (size < 86_400) return [Math.trunc(seconds / 3600), "hour"];
  }
  const days =
    (Date.parse(day ?? dayIn(date, timeZone)) - Date.parse(dayIn(new Date(now), timeZone))) /
    dayLength;
  const size = Math.abs(days);
  if (size < 30) return [days, "day"];
  if (size < 365) return [Math.sign(days) * Math.min(Math.trunc(size / 30), 11), "month"];
  return [Math.sign(days) * Math.trunc(size / 365), "year"];
};

const textOf = (
  read: ReadDate,
  style: DateStyle,
  { locale, timeZone, now = Date.now() }: FormatDateOptions,
): string => {
  const { date, day } = read;
  if (style === "relative") {
    const [distance, unit] = distanceOf(read, now, timeZone);
    return relativeFormat(locale, { numeric: "auto" }).format(distance, unit);
  }
  if (style === "day") {
    return formatDay(
      noon(day ?? dayIn(date, timeZone)),
      locale,
      noon(dayIn(new Date(now), timeZone)),
    );
  }
  const hasNoClock = day !== undefined && (style === "time" || style === "date-time");
  return dateFormat(locale, {
    ...styles[hasNoClock ? "date" : style],
    timeZone: day === undefined ? timeZone : "UTC",
  }).format(date);
};

const knownZone = (timeZone: string | undefined) => {
  try {
    dateFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return undefined;
  }
};

export function formatDate(
  value: string | number | Date,
  style: DateStyle,
  options: FormatDateOptions = {},
): string {
  const read = readDate(value);
  return read ? textOf(read, style, { ...options, timeZone: knownZone(options.timeZone) }) : "";
}

const numberOptions = (style: NumberStyle): Intl.NumberFormatOptions => {
  if (style === "number") return {};
  if (style === "compact") return { notation: "compact" };
  if (style === "percent") return { style: "percent" };
  return "currency" in style
    ? { style: "currency", currency: style.currency }
    : { style: "unit", unit: style.unit };
};

export const formatNumber = (
  value: number,
  style: NumberStyle = "number",
  locale?: string,
): string => numberFormat(locale, numberOptions(style)).format(value);

export const formatList = (items: readonly string[], locale?: string): string =>
  listFormat(locale, { type: "conjunction" }).format(items);

export const followsClock = (style: DateStyle) => style === "relative" || style === "day";

export interface TimeView {
  dateTime: string;
  title: string;
  text: string;
}

export function timeView(
  value: string | number | Date,
  {
    format,
    locale,
    timeZone,
    isLocal,
  }: {
    format: DateStyle;
    locale: string | undefined;
    timeZone: string | undefined;
    isLocal: boolean;
  },
): TimeView | undefined {
  const read = readDate(value);
  if (!read) return undefined;
  const zone = knownZone(timeZone) ?? (isLocal ? undefined : "UTC");
  const absolute = format === "relative" ? "date-time" : format === "day" ? "date" : format;
  return {
    dateTime: read.day ?? read.date.toISOString(),
    title: dateFormat(locale, {
      dateStyle: "full",
      ...(read.day === undefined ? { timeStyle: "short", timeZone: zone } : { timeZone: "UTC" }),
    }).format(read.date),
    text: textOf(read, isLocal ? format : absolute, { locale, timeZone: zone }),
  };
}

const clockInterval = 30_000;
const clockListeners = new Set<() => void>();
let clock: ReturnType<typeof setInterval> | undefined;

const tick = () => {
  for (const listener of clockListeners) listener();
};

const windClock = () => {
  const isNeeded = clockListeners.size > 0 && !document.hidden;
  if (isNeeded) clock ??= setInterval(tick, clockInterval);
  else {
    clearInterval(clock);
    clock = undefined;
  }
};

const followVisibility = () => {
  windClock();
  if (!document.hidden) tick();
};

export function subscribeClock(listener: () => void): () => void {
  const own = () => listener();
  if (clockListeners.size === 0) document.addEventListener("visibilitychange", followVisibility);
  clockListeners.add(own);
  windClock();
  return () => {
    clockListeners.delete(own);
    if (clockListeners.size === 0)
      document.removeEventListener("visibilitychange", followVisibility);
    windClock();
  };
}

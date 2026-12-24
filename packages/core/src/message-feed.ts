import { dateFormat } from "./date-format.ts";
export type MessageTime = Date | number | string;

export interface MessageWindow {
  start: number;
  end: number;
  before: number;
  after: number;
}

export const messageOffset = (sizes: readonly number[], gap: number, index: number): number =>
  sizes.slice(0, index).reduce((total, size) => total + size + gap, 0);

export function windowMessages(
  sizes: readonly number[],
  gap: number,
  scrollTop: number,
  viewportSize: number,
  overscan: number,
): MessageWindow {
  const count = sizes.length;
  let offset = 0;
  let first = count;
  let last = count;
  for (let index = 0; index < count; index += 1) {
    const bottom = offset + sizes[index]!;
    if (first === count && bottom > scrollTop) first = index;
    if (offset >= scrollTop + viewportSize) {
      last = index;
      break;
    }
    offset = bottom + gap;
  }
  if (first === count) first = Math.max(0, count - 1);
  const start = Math.max(0, first - overscan);
  const end = Math.min(count, Math.max(last, first + 1) + overscan);
  const span = (from: number, to: number) => {
    let total = 0;
    for (let index = from; index < to; index += 1) total += sizes[index]! + gap;
    return total;
  };
  return { start, end, before: span(0, start), after: span(end, count) };
}

export const readTime = (time: MessageTime | null | undefined): Date | undefined => {
  const date = new Date(time ?? NaN);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const startOfDay = (time: Date) => new Date(time).setHours(0, 0, 0, 0);

const dayLength = 86_400_000;

export const isSameDay = (one: MessageTime, other: MessageTime): boolean =>
  startOfDay(new Date(one)) === startOfDay(new Date(other));

export const formatDay = (
  time: MessageTime,
  locale: string | undefined,
  now: MessageTime = Date.now(),
) => {
  const day = new Date(time);
  const today = new Date(now);
  const distance = Math.round((startOfDay(day) - startOfDay(today)) / dayLength);
  if (distance === 0 || distance === -1) {
    const text = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(distance, "day");
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  }
  return dateFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(day.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
  }).format(day);
};

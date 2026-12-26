import { readTime, startOfNextInterval } from "./calendar.ts";
import { dayOf } from "./days.ts";
import type { Zone } from "./repeat.ts";
import type { EventPlace, ScheduledEvent } from "./schedule.ts";
import { readSeries, type Series } from "./series.ts";

export const occurrenceId = (series: string, start: string): string => `${series}@${start}`;

export const occurrenceOf = <T extends ScheduledEvent>(
  event: T,
  { start, end }: Pick<EventPlace, "start" | "end">,
): T => {
  const { repeat: _repeat, except: _except, ...rest } = event;
  return {
    ...rest,
    start,
    end,
    id: occurrenceId(event.id, start),
    series: event.id,
    occurrence: start,
  } as T;
};

const leftOut = (events: readonly ScheduledEvent[], zone: Zone) => {
  const replaced = new Map<string, Set<number | undefined>>();
  for (const { series, occurrence } of events) {
    if (series === undefined || occurrence === undefined) continue;
    const times = replaced.get(series) ?? new Set();
    replaced.set(series, times.add(readTime(occurrence, zone)));
  }
  return ({ id, except = [] }: ScheduledEvent): ReadonlySet<number | undefined> =>
    new Set([...(replaced.get(id) ?? []), ...except.map((start) => readTime(start, zone))]);
};

export const occurrencesIn = <T extends ScheduledEvent>(
  events: readonly T[],
  range: { start: string; end: string },
  zone: Zone = {},
): readonly T[] => {
  if (events.every(({ repeat }) => repeat === undefined)) return events;
  const from = readTime(range.start, zone);
  const last = readTime(range.end, zone);
  const isLeftOut = leftOut(events, zone);

  const occurrences = (event: T, series: Series): T[] => {
    if (from === undefined || last === undefined) return [];
    const until = startOfNextInterval(last, { unit: "day" }, zone);
    const gone = isLeftOut(event);
    const lastDay = series.dayOf(event.end) ?? series.first;
    const earliest = dayOf(range.start.slice(0, 10))! - 1 - (lastDay - series.first);
    const latest = dayOf(range.end.slice(0, 10))! + 1;
    const found: T[] = [];
    for (const day of series.days(earliest)) {
      if (day > latest) break;
      const place = series.spanOn(day);
      if (place.from >= until || gone.has(place.from)) continue;
      if (place.until > from || place.from === from) found.push(occurrenceOf(event, place));
    }
    return found;
  };

  return events.flatMap((event) => {
    if (event.repeat === undefined) return event;
    const series = readSeries(event, zone);
    return series ? occurrences(event, series) : event;
  });
};

import { dateOf, isLocal, readTime, writeTime } from "./calendar.ts";
import { dateOfDay, dayOf, isDate } from "./days.ts";
import {
  daysFrom,
  firstStart,
  lastDayUntil,
  readRepeat,
  timeOn,
  type FirstStart,
  type RepeatRule,
  type Zone,
} from "./repeat.ts";
import { eventSpan, type EventPlace } from "./schedule.ts";

export interface RepeatingEvent {
  start: string;
  repeat?: string;
  except?: readonly string[];
  timeZone?: string;
}

const wallOf = (day: number, clock: string) => readTime(`${dateOfDay(day)}${clock}`)!;

const lastDayOf = (rule: RepeatRule, first: FirstStart) =>
  rule.until === undefined ? undefined : lastDayUntil(rule.until, first.zone, first);

const daysOf = (rule: RepeatRule | undefined, first: FirstStart, from: number) => {
  if (!rule) return [first.day];
  const until = lastDayOf(rule, first);
  return daysFrom(
    until === undefined ? rule : ({ ...rule, until: dateOfDay(until) } as RepeatRule),
    first.day,
    from,
  );
};

const isZone = (timeZone: string) => {
  try {
    dateOf(0, { timeZone });
    return true;
  } catch {
    return false;
  }
};

export const clockZoneOf = (
  { start, timeZone }: Pick<RepeatingEvent, "start" | "timeZone">,
  zone: Zone,
): Zone => ({
  timeZone:
    timeZone !== undefined && isZone(timeZone)
      ? timeZone
      : isLocal(start)
        ? zone.timeZone
        : undefined,
});

const ruleOf = ({ start, repeat, timeZone }: RepeatingEvent): RepeatRule | undefined =>
  repeat === undefined || (!isDate(start) && timeZone !== undefined && !isZone(timeZone))
    ? undefined
    : readRepeat(repeat);

export interface SeriesPlace extends Pick<EventPlace, "start" | "end"> {
  from: number;
  until: number;
}

export interface Series {
  rule: RepeatRule;
  first: number;
  until: number | undefined;
  clock: Zone;
  time: string;
  days: (from: number) => Iterable<number>;
  dayOf: (start: string) => number | undefined;
  spanOn: (day: number) => SeriesPlace;
  placeOn: (day: number) => Pick<EventPlace, "start" | "end">;
}

export const readSeries = (
  event: RepeatingEvent & Pick<EventPlace, "end">,
  zone: Zone,
): Series | undefined => {
  const rule = ruleOf(event);
  const clock = clockZoneOf(event, zone);
  const first = firstStart(event.start, zone, clock);
  const last = firstStart(event.end, zone, clock);
  if (!rule || !first || !last) return undefined;
  const wallLength = wallOf(last.day, last.clock) - wallOf(first.day, first.clock);
  const isSkipped = (day: number) =>
    readTime(writeTime(timeOn(day, first), "", clock)) !== wallOf(day, first.clock);
  const startsSkipped = first.clock !== "" && wallLength >= 0 && isSkipped(first.day);
  const span = eventSpan(event, zone);
  if (!span && !startsSkipped) return undefined;
  const length = span && !startsSkipped ? span.end - span.start : wallLength;

  const timedPlace = (day: number) => {
    const wall = wallOf(day, first.clock);
    const start = timeOn(day, first);
    const wallEnd = readTime(new Date(wall + wallLength).toISOString().slice(0, -1), clock)!;
    const end = isSkipped(day) || wallEnd < start ? start + length : wallEnd;
    return {
      start: writeTime(start, event.start, zone),
      end: writeTime(end, event.end, zone),
      from: start,
      until: end,
    };
  };

  const spanOn = (day: number): SeriesPlace => {
    if (day === first.day && !startsSkipped)
      return { start: event.start, end: event.end, from: span!.start, until: span!.end };
    if (first.clock !== "") return timedPlace(day);
    const place = { start: dateOfDay(day), end: dateOfDay(day + last.day - first.day) };
    const days = eventSpan(place, zone)!;
    return { ...place, from: days.start, until: days.end };
  };

  return {
    rule,
    first: first.day,
    until: lastDayOf(rule, first),
    clock,
    time: first.clock,
    days: (from) => daysOf(rule, first, from),
    dayOf: (start) =>
      readTime(start, zone) === undefined ? undefined : firstStart(start, zone, clock)!.day,
    spanOn,
    placeOn: (day) => {
      const { start, end } = spanOn(day);
      return { start, end };
    },
  };
};

export const nextStarts = (
  event: RepeatingEvent,
  after: string,
  count: number,
  zone: Zone = {},
): string[] => {
  const clock = clockZoneOf(event, zone);
  const first = firstStart(event.start, zone, clock);
  const since = readTime(after, zone);
  if (!first || since === undefined) return [];
  const excepted = new Set(event.except?.map((start) => readTime(start, zone)));
  const rule = ruleOf(event);
  const from = dayOf(writeTime(since, "", clock).slice(0, 10))! - 1;
  const starts: string[] = [];
  for (const day of daysOf(rule, first, from)) {
    if (starts.length >= count) break;
    const time = day === first.day ? readTime(event.start, zone)! : timeOn(day, first);
    if (time <= since || excepted.has(time)) continue;
    starts.push(day === first.day ? event.start : writeTime(time, event.start, zone));
  }
  return starts;
};

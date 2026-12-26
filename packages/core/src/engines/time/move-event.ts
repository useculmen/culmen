import { isLocal, readTime, writeTime } from "./calendar.ts";
import { dateOfDay, isDate } from "./days.ts";
import { occurrenceOf } from "./occurrences.ts";
import {
  dayAfter,
  followDay,
  keepsOthers,
  matches,
  shiftDay,
  spellOut,
  untilAfterShift,
} from "./repeat-shift.ts";
import { firstStart, readRepeat, writeRepeat, type RepeatRule, type Zone } from "./repeat.ts";
import {
  eventSpan,
  type EventMove,
  type EventMoveRequest,
  type EventPlace,
  type RepeatScope,
  type ScheduledEvent,
} from "./schedule.ts";
import { readSeries, type Series } from "./series.ts";

const lengthened = (event: ScheduledEvent, start: string, zone: Zone) => {
  const onClock = isLocal(event.start) && isLocal(event.end);
  const read = (value: string) => readTime(value, onClock ? {} : zone)!;
  const end = read(start) + read(event.end) - read(event.start);
  return writeTime(end, event.end, onClock ? {} : zone);
};

const newTimes = (
  event: ScheduledEvent,
  { start, end }: EventMoveRequest,
  zone: Zone,
): Pick<EventPlace, "start" | "end"> | undefined => {
  const span = eventSpan(event, zone);
  if (!span) return start === undefined || end === undefined ? undefined : { start, end };
  const write = (value: string, like: string) => {
    const time = readTime(value, zone);
    return time === undefined || isDate(value) || span.allDay ? value : writeTime(time, like, zone);
  };
  if (end !== undefined)
    return {
      start: start === undefined ? event.start : write(start, event.start),
      end: write(end, event.end),
    };
  if (start === undefined) return { start: event.start, end: event.end };
  if (readTime(start, zone) === undefined || (span.allDay && !isDate(start))) return undefined;
  const clock = span.allDay ? "" : writeTime(span.start, "", zone).slice(10);
  const from = write(isDate(start) ? `${start}${clock}` : start, event.start);
  return { start: from, end: lengthened(event, from, zone) };
};

const placeOf = ({ start, end, resource }: EventPlace): EventPlace => ({
  start,
  end,
  ...(resource !== undefined && { resource }),
});

interface Aim<T> {
  event: T;
  series?: Series | undefined;
  day?: number;
}

const aimAt = <T extends ScheduledEvent>(
  events: readonly T[],
  { event: id, occurrence }: EventMoveRequest,
  zone: Zone,
): Aim<T> | undefined => {
  const stored = events.find((event) => event.id === id);
  const owner =
    stored ??
    events
      .filter((event) => event.repeat !== undefined && id.startsWith(`${event.id}@`))
      .toSorted((one, other) => other.id.length - one.id.length)[0];
  if (!owner) return undefined;
  if (owner.repeat === undefined) return { event: owner };
  const series = readSeries(owner, zone);
  if (!series) return undefined;
  const start = stored ? occurrence : id.slice(owner.id.length + 1);
  if (start === undefined) return { event: owner, series };
  const time = readTime(start, zone);
  const day = series.dayOf(start);
  if (time === undefined || day === undefined) return undefined;
  const moved = events.find(
    (event) =>
      event.series === owner.id &&
      event.occurrence !== undefined &&
      readTime(event.occurrence, zone) === time,
  );
  if (moved) return { event: moved };
  const isLeftOut = owner.except?.some((except) => readTime(except, zone) === time);
  const [found] = series.days(day);
  const isReal = found === day && readTime(series.placeOn(day).start, zone) === time;
  return isReal && !isLeftOut ? { event: owner, series, day } : undefined;
};

const isSamePlace = (one: EventPlace, other: EventPlace, zone: Zone) => {
  const [before, after] = [eventSpan(one, zone), eventSpan(other, zone)];
  return (
    before?.start === after?.start &&
    before?.end === after?.end &&
    before?.allDay === after?.allDay &&
    one.resource === other.resource
  );
};

const isSameRule = (one: RepeatRule | undefined, other: RepeatRule | undefined) =>
  (one && writeRepeat(one)) === (other && writeRepeat(other));

const newId = (events: readonly ScheduledEvent[], series: string, start: string) => {
  const ids = new Set(events.map(({ id }) => id));
  const wanted = `${series}/${start}`;
  let id = wanted;
  for (let count = 2; ids.has(id); count += 1) id = `${wanted}/${count}`;
  return id;
};

interface PlannedMove<T> {
  scopes: readonly RepeatScope[];
  run: (scope: RepeatScope | undefined) => { events: T[]; move: EventMove };
}

const planMove = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest,
  zone: Zone,
): PlannedMove<T> | undefined => {
  const aim = aimAt(events, request, zone);
  if (!aim) return undefined;
  const { event, series } = aim;
  const day = aim.day ?? series?.first;
  const at = aim.day === undefined ? event : { ...event, ...series!.placeOn(aim.day) };
  const times = newTimes(at, request, zone);
  if (!times || !eventSpan(times, zone)) return undefined;

  const wanted = request.repeat === undefined ? event.repeat : request.repeat || undefined;
  const wantedRule = wanted === undefined ? undefined : readRepeat(wanted);
  if (wanted !== undefined && !wantedRule) return undefined;
  const changesRule = !isSameRule(wantedRule, series?.rule);
  const newRule = changesRule ? wanted : undefined;
  const resource = request.resource ?? event.resource;
  const from = placeOf(at);
  const to = placeOf({ ...times, ...(resource !== undefined && { resource }) });
  if (!changesRule && isSamePlace(from, to, zone)) return undefined;

  const move: EventMove = {
    event: event.id,
    from: { ...from, ...(changesRule && event.repeat !== undefined && { repeat: event.repeat }) },
    to: { ...to, ...(newRule !== undefined && { repeat: newRule }) },
  };
  const replaceWith = (...next: T[]) =>
    events.flatMap((entry) => (entry === event ? next : [entry]));

  if (!series || day === undefined) {
    const next = { ...event, ...to, ...(newRule !== undefined && { repeat: newRule }) };
    return { scopes: [], run: () => ({ events: replaceWith(next), move }) };
  }

  const { rule, first, clock } = series;
  const newDay = firstStart(to.start, zone, clock)!.day;
  const isFirst = day === first;
  const fits = changesRule || keepsOthers(rule, first, day, newDay);
  const stops = changesRule && newRule === undefined;
  const [earliest] = series.days(newDay);
  const isClear = newDay >= day || earliest === day;
  const scopes: RepeatScope[] =
    aim.day === undefined
      ? fits
        ? ["all"]
        : []
      : [
          ...(changesRule ? [] : ["one" as const]),
          ...(!isFirst && fits && isClear ? ["following" as const] : []),
          ...((isFirst && fits) || day === newDay ? ["all" as const] : []),
        ];
  if (scopes.length === 0) return undefined;

  const shift = changesRule ? (shown: number) => shown : shiftDay(rule, first, day, newDay);

  const ruleFrom = (start: string, made: number) => {
    const like = { start, timeZone: clock.timeZone };
    if (changesRule) {
      if (newRule === undefined) return undefined;
      const given = readRepeat(newRule)!;
      return made > 0 && given.count !== undefined && given.count === rule.count
        ? writeRepeat({ ...given, count: given.count - made }, like)
        : newRule;
    }
    const keepsDays = day === newDay;
    if (keepsDays && (rule.until === undefined || start === event.start) && made === 0)
      return event.repeat;
    const next = followDay(rule, first, day, newDay);
    return writeRepeat(
      rule.count !== undefined
        ? ({ ...next, count: rule.count - made } as RepeatRule)
        : rule.until !== undefined
          ? ({
              ...next,
              until: dateOfDay(untilAfterShift(series, series.until!, shift)),
            } as RepeatRule)
          : next,
      like,
    );
  };

  const withRule = (next: T, repeat: string | undefined, except: readonly string[]): T => {
    const { repeat: _repeat, except: _except, ...rest } = next;
    return {
      ...rest,
      ...(repeat !== undefined && { repeat }),
      ...(except.length > 0 && repeat !== undefined && { except }),
    } as T;
  };

  const shiftStart = (next: T) => {
    const shifted = readSeries(next, zone);
    return (start: string) => {
      const old = shifted && series.dayOf(start);
      const moved = old === undefined ? undefined : shift(old);
      return moved === undefined ? undefined : shifted!.placeOn(moved).start;
    };
  };

  const isLater = (start: string) => (series.dayOf(start) ?? -Infinity) >= day;

  const pointReplaced = (list: readonly T[], next: T, applies: (start: string) => boolean) => {
    const shiftOne = shiftStart(next);
    return list.flatMap((entry) => {
      if (entry.series !== event.id || entry.occurrence === undefined || !applies(entry.occurrence))
        return entry;
      if (stops) return [];
      return {
        ...entry,
        series: next.id,
        occurrence: shiftOne(entry.occurrence) ?? entry.occurrence,
      };
    });
  };

  const changeOne = () => {
    const added = {
      ...occurrenceOf(event, at),
      ...to,
      id: newId(events, event.id, at.start),
    };
    return { events: replaceWith(event, added), added: added.id };
  };

  const changeFollowing = () => {
    let made = 0;
    if (rule.count !== undefined)
      for (const shown of series.days(-Infinity)) {
        if (shown >= day) break;
        made += 1;
      }
    const ended = withRule(
      event,
      writeRepeat(
        (rule.count === undefined
          ? { ...rule, until: dateOfDay(day - 1) }
          : { ...rule, count: made }) as RepeatRule,
        { start: event.start, timeZone: clock.timeZone },
      ),
      event.except?.filter((start) => !isLater(start)) ?? [],
    );
    const bare = {
      ...event,
      ...to,
      id: newId(events, event.id, at.start),
    };
    const repeat = ruleFrom(to.start, made);
    const plain = withRule(bare, repeat, []);
    const later = event.except?.filter(isLater).map((start) => shiftStart(plain)(start) ?? start);
    const next = withRule(bare, repeat, later ?? []);
    return {
      events: pointReplaced(replaceWith(ended, next), next, isLater),
      added: next.id,
    };
  };

  const changeAll = () => {
    const isMoved = to.start !== at.start || to.end !== at.end;
    const place = (on: number) =>
      isMoved || on !== first
        ? readSeries({ ...event, ...to, repeat: "FREQ=DAILY" }, zone)!.placeOn(on)
        : { start: event.start, end: event.end };
    let repeat = newRule;
    let begin = isFirst ? newDay : first;
    if (newRule !== undefined && !isFirst) {
      const spelled = spellOut(readRepeat(newRule)!, day);
      repeat = writeRepeat(spelled, { start: event.start, timeZone: clock.timeZone });
      if (matches(spelled, day, day) && !matches(spelled, first, first))
        begin = dayAfter(spelled, first, first) ?? first;
    }
    const base = { ...event, ...to, ...(!isFirst && !stops && place(begin)) };
    if (!changesRule) repeat = ruleFrom(base.start, 0);
    const plain = withRule(base, repeat, []);
    const next = withRule(
      base,
      repeat,
      event.except?.map((start) => shiftStart(plain)(start) ?? start) ?? [],
    );
    return { events: pointReplaced(replaceWith(next), next, () => true) };
  };

  return {
    scopes,
    run: (scope) => {
      const { events: next, ...rest } = {
        one: changeOne,
        following: changeFollowing,
        all: changeAll,
      }[scope!]();
      return {
        events: next,
        move: {
          ...move,
          ...(aim.day !== undefined && { occurrence: at.start }),
          scope: scope!,
          ...rest,
        },
      };
    },
  };
};

export const repeatScopes = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest,
  zone: Zone = {},
): readonly RepeatScope[] => planMove(events, request, zone)?.scopes ?? [];

export const moveEvent = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest,
  zone: Zone = {},
): { events: T[]; move: EventMove } | undefined => {
  const plan = planMove(events, request, zone);
  if (!plan) return undefined;
  const { scopes, run } = plan;
  if (scopes.length === 0) return run(undefined);
  const scope = request.scope ?? (scopes.length === 1 ? scopes[0] : undefined);
  return scope && scopes.includes(scope) ? run(scope) : undefined;
};

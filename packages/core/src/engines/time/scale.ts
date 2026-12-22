import {
  startOfInterval,
  startOfNextInterval,
  type TimeCalendar,
  type TimeInterval,
} from "./calendar.ts";

export interface TimeRange {
  start: number;
  end: number;
}

export interface TimePlacement {
  offset: number;
  size: number;
  startsBefore: boolean;
  endsAfter: boolean;
}

export interface TimeTick extends TimeRange, TimePlacement {}

export interface TimeScale extends TimeRange {
  positionOf: (time: number) => number;
  timeAt: (position: number) => number;
  place: (range: TimeRange) => TimePlacement | undefined;
  ticks: (interval: TimeInterval, within?: TimeRange) => TimeTick[];
  snap: (time: number, interval: TimeInterval) => number;
}

export interface TimeScaleOptions extends TimeRange, TimeCalendar {}

export const createTimeScale = ({ start, end, ...calendar }: TimeScaleOptions): TimeScale => {
  const duration = end - start;
  if (!(duration > 0) || !Number.isFinite(duration))
    throw new RangeError("A time scale takes an end that is after its start.");

  const positionOf = (time: number) => (time - start) / duration;

  const place = (range: TimeRange): TimePlacement | undefined => {
    const shown =
      range.start === range.end
        ? range.start >= start && range.start <= end
        : range.start < range.end && range.start < end && range.end > start;
    if (!shown) return undefined;
    const offset = positionOf(Math.max(range.start, start));
    return {
      offset,
      size: positionOf(Math.min(range.end, end)) - offset,
      startsBefore: range.start < start,
      endsAfter: range.end > end,
    };
  };

  return {
    start,
    end,
    positionOf,
    timeAt: (position) => start + position * duration,
    place,
    ticks: (interval, within = { start, end }) => {
      const ticks: TimeTick[] = [];
      const until = Math.min(within.end, end);
      let from = startOfInterval(Math.max(within.start, start), interval, calendar);
      while (from < until) {
        const next = startOfNextInterval(from, interval, calendar);
        const range = { start: from, end: next };
        const placement = place(range);
        if (placement) ticks.push({ ...range, ...placement });
        from = next;
      }
      return ticks;
    },
    snap: (time, interval) => {
      const before = startOfInterval(time, interval, calendar);
      const after = startOfNextInterval(time, interval, calendar);
      return time - before < after - time ? before : after;
    },
  };
};

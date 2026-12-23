import { stackSpans, type Span } from "@ui-sdk/core";

export interface SpanPlace {
  track: number;
  start: number;
  size: number;
  lane: number;
  lanes: number;
}

export interface ScheduleArrangement {
  bars: ReadonlyMap<string, SpanPlace>;
  timed: ReadonlyMap<string, SpanPlace>;
  lanes: number;
  more: ReadonlyMap<string, number>;
  beside: (id: string, key: string) => string | undefined;
}

export interface ArrangeOptions {
  weeks: readonly (readonly string[])[];
  minutes: number;
  shortest?: number;
  mostLanes?: number;
  always?: string | undefined;
}

export const moreId = (date: string) => `more@${date}`;

const place = (
  span: Span,
  track: number,
  length: number,
  { lane, lanes }: { lane: number; lanes: number },
): SpanPlace => ({
  track,
  start: span.start / length,
  size: (span.end - span.start) / length,
  lane,
  lanes,
});

export const arrangeSchedule = (
  { bars, timed }: { bars: readonly Span[]; timed: readonly Span[] },
  { weeks, minutes, shortest = 30, mostLanes = Infinity, always }: ArrangeOptions,
): ScheduleArrangement => {
  const dates = weeks.flat();
  const days: string[][] = dates.map(() => []);
  const firstDays = weeks.map((week) => week[0]!);
  const barPlaces = new Map<string, SpanPlace>();
  const more = new Map<string, number>();
  let deepest = 0;
  const barStacks = stackSpans(bars);
  const byLane = bars.toSorted(
    (one, other) => barStacks.get(one.id)!.lane - barStacks.get(other.id)!.lane,
  );
  for (const span of byLane) {
    const week = firstDays.indexOf(span.track);
    const length = weeks[week]?.length ?? 0;
    if (span.start >= length) continue;
    const stack = barStacks.get(span.id)!;
    const first = dates.indexOf(span.track) + span.start;
    if (stack.lane >= mostLanes && span.id !== always) {
      for (let day = first; day < first + Math.min(span.end, length) - span.start; day += 1)
        more.set(dates[day]!, (more.get(dates[day]!) ?? 0) + 1);
      continue;
    }
    const lane = Math.min(stack.lane, mostLanes - 1);
    deepest = Math.max(deepest, lane + 1);
    barPlaces.set(span.id, place(span, week, length, { lane, lanes: stack.lanes }));
    days[first]!.push(span.id);
  }

  const timedPlaces = new Map<string, SpanPlace>();
  const timedStacks = stackSpans(
    timed.map((span) => ({ ...span, end: Math.max(span.end, span.start + shortest) })),
  );
  for (const span of timed.toSorted((one, other) => one.start - other.start)) {
    const day = dates.indexOf(span.track);
    if (day < 0) continue;
    timedPlaces.set(span.id, place(span, day, minutes, timedStacks.get(span.id)!));
    days[day]!.push(span.id);
  }
  dates.forEach((date, day) => {
    if (more.has(date)) days[day]!.push(moreId(date));
  });

  const nextDay = (from: number, by: number) => {
    for (let day = from + by; day >= 0 && day < days.length; day += by)
      if (days[day]!.length > 0) return days[day]!;
    return undefined;
  };

  return {
    bars: barPlaces,
    timed: timedPlaces,
    lanes: deepest,
    more,
    beside: (id, key) => {
      const day = days.findIndex((ids) => ids.includes(id));
      if (day < 0) return undefined;
      const ids = days[day]!;
      const at = ids.indexOf(id);
      if (key === "Home") return ids[0];
      if (key === "End") return ids.at(-1);
      if (key === "ArrowUp") return ids[at - 1] ?? nextDay(day, -7)?.at(-1) ?? id;
      if (key === "ArrowDown") return ids[at + 1] ?? nextDay(day, 7)?.[0] ?? id;
      if (key !== "ArrowLeft" && key !== "ArrowRight") return undefined;
      const others = nextDay(day, key === "ArrowLeft" ? -1 : 1);
      return others?.[Math.min(at, others.length - 1)] ?? id;
    },
  };
};

import type { RunEvent } from "./events.ts";
import type { RunLog } from "./record.ts";
import type { RunsState } from "./state.ts";

export interface ReplayRange {
  start: number;
  end: number;
}

export interface RunReplay {
  range: () => ReplayRange | undefined;
  seqAt: (time: number) => number;
  stateAt: (time: number) => RunsState;
  step: (time: number, direction: "next" | "previous") => number | undefined;
  advance: (time: number, by: number, options?: { longestGap?: number }) => number;
}

const isDelta = (event: RunEvent) => event.type === "message" && event.change.type === "delta";

const countUpTo = (times: readonly number[], time: number) => {
  let low = 0;
  let high = times.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (times[middle]! <= time) low = middle + 1;
    else high = middle;
  }
  return low;
};

export interface RunReplayOptions {
  isStep?: (event: RunEvent) => boolean;
}

export function createRunReplay(
  log: Pick<RunLog, "events" | "stateAt">,
  { isStep = () => true }: RunReplayOptions = {},
): RunReplay {
  const times: number[] = [];
  const steps: number[] = [];
  let first: RunEvent | undefined;
  let last: RunEvent | undefined;

  const read = () => {
    const events = log.events();
    if (events[0] !== first || events[times.length - 1] !== last) {
      times.length = 0;
      steps.length = 0;
    }
    for (let index = times.length; index < events.length; index += 1) {
      const event = events[index]!;
      const time = Math.max(event.at, times.at(-1) ?? 0);
      times.push(time);
      if (!isDelta(event) && isStep(event)) steps.push(time);
    }
    first = events[0];
    last = events.at(-1);
    return events;
  };

  const seqAt = (time: number) => read()[countUpTo(times, time) - 1]?.seq ?? 0;

  return {
    range: () => {
      read();
      return times.length === 0 ? undefined : { start: times[0]!, end: times.at(-1)! };
    },
    seqAt,
    stateAt: (time) => log.stateAt(seqAt(time)),
    step: (time, direction) => {
      read();
      return direction === "next"
        ? steps[countUpTo(steps, time)]
        : steps.findLast((step) => step < time);
    },
    advance: (time, by, { longestGap = Infinity } = {}) => {
      read();
      let now = time;
      let left = by;
      while (left > 0) {
        const count = countUpTo(times, now);
        const next = times[count];
        if (next === undefined) return now;
        const cut = Math.min(next, (times[count - 1] ?? next) + longestGap);
        if (now >= cut) now = next;
        else {
          const move = Math.min(left, cut - now);
          now += move;
          left -= move;
        }
      }
      return now;
    },
  };
}

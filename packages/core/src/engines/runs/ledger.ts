import { sameValue } from "../../same-value.ts";
import type { RunEvent } from "./events.ts";
import { applyRunEvent, noRuns, type RunsState } from "./state.ts";

export const runEventKey = (event: { runId: string; id: string }) =>
  JSON.stringify([event.runId, event.id, "by" in event]);

export interface Ledger {
  events: () => readonly RunEvent[];
  state: () => RunsState;
  stateAt: (seq: number) => RunsState;
  has: (key: string) => boolean;
  add: (event: RunEvent) => void;
  confirmed: () => number;
  waiting: () => readonly RunEvent[];
  receive: (events: readonly RunEvent[]) => readonly RunEvent[];
  drop: (keys: ReadonlySet<string>) => void;
  start: () => number;
  startFrom: (state: RunsState) => void;
  readHistory: () => { add: (events: readonly RunEvent[]) => boolean; finish: () => boolean };
}

interface Snapshot {
  count: number;
  state: RunsState;
}

const skipped = (seq: number) => new Error(`The run store skipped an event after position ${seq}.`);

export const createLedger = (snapshotEvery: number): Ledger => {
  let events: RunEvent[] = [];
  let keys = new Set<string>();
  let snapshots: Snapshot[] = [{ count: 0, state: noRuns }];
  let state = noRuns;
  let confirmed = 0;

  const base = () => snapshots[0]!.state;

  const confirmedSeq = () => events[confirmed - 1]?.seq ?? base().seq;

  const add = (event: RunEvent) => {
    events.push(event);
    keys.add(runEventKey(event));
    state = applyRunEvent(state, event);
    if (events.length - snapshots.at(-1)!.count >= snapshotEvery)
      snapshots.push({ count: events.length, state });
  };

  const stateAt = (seq: number) => {
    if (seq >= state.seq) return state;
    const { count, state: from } =
      snapshots.findLast((snapshot) => snapshot.state.seq <= seq) ?? snapshots[0]!;
    let result = from;
    for (let index = count; index < events.length && events[index]!.seq <= seq; index += 1)
      result = applyRunEvent(result, events[index]!);
    return result;
  };

  const putBack = (waiting: readonly RunEvent[]) => {
    for (const event of waiting)
      if (!keys.has(runEventKey(event))) add({ ...event, seq: state.seq + 1 });
  };

  const takeWaiting = () => {
    const seq = confirmedSeq();
    state = stateAt(seq);
    const waiting = events.splice(confirmed);
    for (const event of waiting) keys.delete(runEventKey(event));
    while (snapshots.at(-1)!.count > confirmed) snapshots.pop();
    return waiting;
  };

  return {
    events: () => events,
    state: () => state,
    stateAt,
    has: (key) => keys.has(key),
    add,
    confirmed: confirmedSeq,
    waiting: () => events.slice(confirmed),
    receive: (given) => {
      const next = given.filter(({ seq }) => seq > confirmedSeq());
      if (next.length === 0) return next;
      if (next.some(({ seq }, index) => seq !== confirmedSeq() + index + 1))
        throw skipped(confirmedSeq());
      if (next.every((event, index) => sameValue(events[confirmed + index], event))) {
        confirmed += next.length;
        return [];
      }
      const waiting = takeWaiting();
      for (const event of next) add(event);
      confirmed = events.length;
      putBack(waiting);
      return next;
    },
    drop: (unwanted) => {
      putBack(takeWaiting().filter((event) => !unwanted.has(runEventKey(event))));
    },
    start: () => base().seq,
    startFrom: (from) => {
      const waiting = takeWaiting();
      events = [];
      keys = new Set();
      snapshots = [{ count: 0, state: from }];
      state = from;
      confirmed = 0;
      putBack(waiting);
    },
    readHistory: () => {
      const older: RunEvent[] = [];
      const before: Snapshot[] = [{ count: 0, state: noRuns }];
      const { seq: end } = base();
      const olderKeys: string[] = [];
      let past = noRuns;
      return {
        add: (page) => {
          for (const event of page) {
            if (past.seq === end) return true;
            if (event.seq <= past.seq) continue;
            if (event.seq > past.seq + 1) throw skipped(past.seq);
            older.push(event);
            olderKeys.push(runEventKey(event));
            past = applyRunEvent(past, event);
            if (older.length % snapshotEvery === 0 && event.seq < end)
              before.push({ count: older.length, state: past });
          }
          return past.seq === end;
        },
        finish: () => {
          if (base().seq !== end) return false;
          const waiting = takeWaiting();
          events = [...older, ...events];
          for (const key of olderKeys) keys.add(key);
          confirmed += older.length;
          snapshots = [
            ...before,
            ...snapshots.map(({ count, state: kept }) => ({
              count: count + older.length,
              state: kept,
            })),
          ];
          putBack(waiting);
          return true;
        },
      };
    },
  };
};

import type { RunEvent } from "./events.ts";
import type { RunsState, RunState } from "./state.ts";

type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type UnstoredEvent = Without<RunEvent, "seq">;

export interface RunPage {
  events: readonly RunEvent[];
  end: number;
}

export interface RunSnapshot {
  seq: number;
  time: number;
  runs: readonly RunState[];
}

export interface RunStore {
  read: (from: number, signal: AbortSignal) => AsyncIterable<RunPage>;
  append: (events: readonly UnstoredEvent[]) => Promise<readonly number[]>;
  snapshot?: (signal: AbortSignal) => Promise<RunSnapshot | undefined>;
}

export type RunStoreProblem = "refused" | "gone";

export class RunStoreError extends Error {
  readonly problem: RunStoreProblem;

  constructor(problem: RunStoreProblem, message: string) {
    super(message);
    this.name = "RunStoreError";
    this.problem = problem;
  }
}

export const snapshotOf = ({ seq, time, runs }: RunsState): RunSnapshot => ({
  seq,
  time,
  runs: [...runs.values()],
});

export const stateFrom = ({ seq, time, runs }: RunSnapshot): RunsState => ({
  seq,
  time,
  runs: new Map(runs.map((run) => [run.id, run])),
});

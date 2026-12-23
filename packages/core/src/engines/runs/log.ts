import type { Actor, Answer, DecidedEvent, ReportedEvent, RunEvent, RunRequest } from "./events.ts";
import {
  applyRunEvent,
  isRequestOpen,
  isRunEnded,
  noRuns,
  openTakeover,
  type RunsState,
} from "./state.ts";

export interface RunLogOptions {
  events?: readonly RunEvent[];
  now?: () => number;
  snapshotEvery?: number;
}

export interface RunLog {
  report: (event: ReportedEvent) => RunEvent | undefined;
  decide: (by: Actor, event: DecidedEvent) => RunEvent | undefined;
  events: () => readonly RunEvent[];
  state: () => RunsState;
  stateAt: (seq: number) => RunsState;
  subscribe: (listener: (event: RunEvent) => void) => () => void;
}

const reportable: ReadonlySet<string> = new Set<ReportedEvent["type"]>([
  "run.started",
  "run.titled",
  "run.status",
  "message",
  "plan",
  "artifact",
  "request",
  "request.closed",
  "usage",
]);

const keyOf = (event: { runId: string; id: string }) =>
  JSON.stringify([event.runId, event.id, "by" in event]);

const isSameActor = (a: Actor, b: Actor) => a.kind === b.kind && a.id === b.id;

const isAllowed = (request: RunRequest, answer: Answer) => {
  if (request.kind === "approval" && answer.kind === "approval") {
    const { decision, optionId } = answer;
    if (!request.options || (decision === "deny" && optionId === undefined)) return true;
    return request.options.some((option) => option.id === optionId && option.decision === decision);
  }
  if (request.kind === "question" && answer.kind === "question") {
    const { values, other } = answer;
    const count = values.length + (other === undefined ? 0 : 1);
    return (
      (request.multiple || count <= 1) &&
      (request.other || other === undefined) &&
      values.every((value) => request.options.some((option) => option.value === value))
    );
  }
  return false;
};

const isDecision = (event: object) =>
  "by" in event ||
  ("how" in event && event.how === "answered") ||
  !reportable.has((event as ReportedEvent).type);

export function createRunLog({
  events: saved = [],
  now = Date.now,
  snapshotEvery = 500,
}: RunLogOptions = {}): RunLog {
  const events: RunEvent[] = [];
  const ids = new Set<string>();
  const snapshots: RunsState[] = [noRuns];
  const listeners = new Set<(event: RunEvent) => void>();
  let state = noRuns;

  const add = (event: RunEvent) => {
    events.push(event);
    ids.add(keyOf(event));
    state = applyRunEvent(state, event);
    if (events.length % snapshotEvery === 0) snapshots.push(state);
  };

  const append = (event: ReportedEvent | (DecidedEvent & { by: Actor })) => {
    if (ids.has(keyOf(event))) return undefined;
    const logged = {
      ...structuredClone(event),
      at: event.at ?? now(),
      seq: state.seq + 1,
    } as RunEvent;
    add(logged);
    for (const listener of listeners) listener(logged);
    return logged;
  };

  for (const event of saved.toSorted((a, b) => a.seq - b.seq))
    if (!ids.has(keyOf(event))) add(event);

  return {
    report: (event) => {
      if (isDecision(event))
        throw new Error(
          `report() does not take this "${event.type}" event. Record what a person decided with decide().`,
        );
      return append(event);
    },
    decide: (by, event) => {
      if (event.type === "request.closed") {
        const entry = state.runs
          .get(event.runId)
          ?.requests.find(({ request }) => request.id === event.requestId);
        if (!entry || !isRequestOpen(entry, event.at ?? now())) return undefined;
        if (!isAllowed(entry.request, event.answer)) return undefined;
      }
      if (event.type === "control.taken" || event.type === "control.returned") {
        const run = state.runs.get(event.runId);
        if (!run) return undefined;
        const holder = openTakeover(run)?.by;
        const canTake = !isRunEnded(run.status) && !(holder && isSameActor(holder, by));
        if (event.type === "control.taken" ? !canTake : !holder) return undefined;
      }
      return append({ ...event, by });
    },
    events: () => events,
    state: () => state,
    stateAt: (seq) => {
      if (seq >= state.seq) return state;
      const base = snapshots.findLast((snapshot) => snapshot.seq <= seq) ?? noRuns;
      const from = snapshots.indexOf(base) * snapshotEvery;
      let result = base;
      for (let index = from; index < events.length && events[index]!.seq <= seq; index += 1)
        result = applyRunEvent(result, events[index]!);
      return result;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

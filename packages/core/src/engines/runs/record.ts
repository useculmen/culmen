import { isFormAnswer } from "../../request-form.ts";
import type { Actor, Answer, DecidedEvent, ReportedEvent, RunEvent, RunRequest } from "./events.ts";
import { runEventKey, type Ledger } from "./ledger.ts";
import { isRequestOpen, isRunEnded, openTakeover, type RunsState } from "./state.ts";

export interface RunLog {
  report: (event: ReportedEvent) => RunEvent | undefined;
  decide: (by: Actor, event: DecidedEvent) => RunEvent | undefined;
  events: () => readonly RunEvent[];
  state: () => RunsState;
  stateAt: (seq: number) => RunsState;
  subscribe: (listener: RunLogListener) => () => void;
}

export type RunLogListener = (events: readonly RunEvent[]) => void;

const reportable: ReadonlySet<string> = new Set<ReportedEvent["type"]>([
  "run.started",
  "run.titled",
  "run.status",
  "message",
  "plan",
  "artifact",
  "request",
  "request.closed",
  "request.delivered",
  "request.undelivered",
  "usage",
]);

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
  if (request.kind === "form" && answer.kind === "form")
    return answer.values === undefined || isFormAnswer(request.fields, answer.values);
  return false;
};

const isDecision = (event: object) =>
  "by" in event ||
  ("how" in event && event.how === "answered") ||
  !reportable.has((event as ReportedEvent).type);

export interface LedgerLog {
  log: RunLog;
  notify: RunLogListener;
}

export const logOn = (ledger: Ledger, now: () => number, onAdd?: () => void): LedgerLog => {
  const listeners = new Set<RunLogListener>();
  const { events, state, stateAt } = ledger;

  const notify: RunLogListener = (added) => {
    for (const listener of listeners) listener(added);
  };

  const append = (event: ReportedEvent | (DecidedEvent & { id: string; by: Actor })) => {
    if (ledger.has(runEventKey(event))) return undefined;
    const logged = {
      ...structuredClone(event),
      at: event.at ?? now(),
      seq: state().seq + 1,
    } as RunEvent;
    ledger.add(logged);
    onAdd?.();
    notify([logged]);
    return logged;
  };

  const log: RunLog = {
    report: (event) => {
      if (isDecision(event))
        throw new Error(
          `report() does not take this "${event.type}" event. Record what a person decided with decide().`,
        );
      return append(event);
    },
    decide: (by, event) => {
      if (event.type === "request.closed") {
        const { runId, requestId, answer } = event;
        const entry = state()
          .runs.get(runId)
          ?.requests.find(({ request }) => request.id === requestId);
        if (!entry || !isRequestOpen(entry, event.at ?? now())) return undefined;
        if (!isAllowed(entry.request, answer)) return undefined;
        return append({ ...event, id: `answer/${requestId}`, by });
      }
      if (event.type === "control.taken" || event.type === "control.returned") {
        const run = state().runs.get(event.runId);
        if (!run) return undefined;
        const holder = openTakeover(run)?.by;
        const canTake = !isRunEnded(run.status) && !(holder && isSameActor(holder, by));
        if (event.type === "control.taken" ? !canTake : !holder) return undefined;
      }
      return append({ ...event, by });
    },
    events,
    state,
    stateAt,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return { log, notify };
};

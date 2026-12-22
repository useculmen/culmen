import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import type {
  Actor,
  Anchor,
  Answer,
  ArtifactRef,
  MessageChange,
  RunEvent,
  RunPlanStep,
  RunRequest,
  RunStatus,
} from "./events.ts";

export interface RunPlan {
  version: number;
  at: number;
  steps: readonly RunPlanStep[];
}

export interface RequestState {
  request: RunRequest;
  at: number;
  expiresAt?: number;
  closed?: { how: "answered" | "expired" | "withdrawn"; at: number; answer?: Answer; by?: Actor };
}

export interface RunComment {
  id: string;
  at: number;
  anchor: Anchor;
  body: string;
  by: Actor;
}

export interface RunState {
  id: string;
  parentId?: string;
  agentId?: string;
  title?: string;
  status: RunStatus;
  reason?: string;
  startedAt: number;
  updatedAt: number;
  messages: readonly ChatMessage[];
  plans: readonly RunPlan[];
  artifacts: readonly ArtifactRef[];
  requests: readonly RequestState[];
  comments: readonly RunComment[];
  usage: { tokens: number; cost: number };
}

export interface RunsState {
  seq: number;
  runs: ReadonlyMap<string, RunState>;
}

export const noRuns: RunsState = { seq: 0, runs: new Map() };

const ended: ReadonlySet<RunStatus> = new Set(["done", "error", "canceled"]);

export const isRunEnded = (status: RunStatus) => ended.has(status);

const put = <T>(list: readonly T[], item: T, same: (other: T) => boolean): readonly T[] => {
  const index = list.findIndex(same);
  return index === -1 ? [...list, item] : list.with(index, item);
};

const extend = (part: MessagePart, delta: string, done: boolean): MessagePart =>
  part.type === "tool-call"
    ? { ...part, input: part.input + delta }
    : { ...part, text: part.text + delta, streaming: !done };

const changeMessages = (
  messages: readonly ChatMessage[],
  change: MessageChange,
): readonly ChatMessage[] => {
  if (change.type === "message")
    return put(messages, change.message, ({ id }) => id === change.message.id);
  const index = messages.findIndex(({ id }) => id === change.messageId);
  const message = messages[index];
  if (!message) return messages;
  const parts =
    change.type === "part"
      ? put(message.parts, change.part, ({ id }) => id === change.part.id)
      : message.parts.map((part) =>
          part.id === change.partId ? extend(part, change.delta, change.done ?? false) : part,
        );
  return messages.with(index, { ...message, parts: [...parts] });
};

export const isRequestOpen = ({ closed, expiresAt }: RequestState, now: number) =>
  !closed && (expiresAt === undefined || expiresAt > now);

const withdrawOpen = (requests: readonly RequestState[], at: number) =>
  requests.map((entry) =>
    entry.closed ? entry : { ...entry, closed: { how: "withdrawn" as const, at } },
  );

const change = (run: RunState, event: RunEvent): RunState => {
  switch (event.type) {
    case "run.started":
      return {
        ...run,
        agentId: event.agentId,
        title: event.title,
        status: "working",
        ...(event.parentId === undefined ? {} : { parentId: event.parentId }),
      };
    case "run.state": {
      const { reason: _, ...rest } = run;
      return {
        ...rest,
        status: event.state,
        ...(event.reason === undefined ? {} : { reason: event.reason }),
        requests: isRunEnded(event.state) ? withdrawOpen(run.requests, event.at) : run.requests,
      };
    }
    case "message":
      return { ...run, messages: changeMessages(run.messages, event.change) };
    case "plan": {
      const latest = run.plans.at(-1);
      const plan = { version: event.version, at: event.at, steps: event.steps };
      if (latest && event.version < latest.version) return run;
      return {
        ...run,
        plans: put(run.plans, plan, ({ version }) => version === event.version),
      };
    }
    case "artifact": {
      const { artifact } = event;
      return {
        ...run,
        artifacts: put(
          run.artifacts,
          artifact,
          ({ id, version }) => id === artifact.id && version === artifact.version,
        ),
      };
    }
    case "request":
      return run.requests.some(({ request }) => request.id === event.request.id)
        ? run
        : {
            ...run,
            requests: [
              ...run.requests,
              {
                request: event.request,
                at: event.at,
                ...(isRunEnded(run.status)
                  ? { closed: { how: "withdrawn" as const, at: event.at } }
                  : {}),
                ...(event.expiresAt === undefined ? {} : { expiresAt: event.expiresAt }),
              },
            ],
          };
    case "request.closed":
      return {
        ...run,
        requests: run.requests.map((entry) =>
          entry.request.id !== event.requestId || entry.closed
            ? entry
            : {
                ...entry,
                closed:
                  event.how === "answered"
                    ? isRequestOpen(entry, event.at)
                      ? { how: event.how, at: event.at, answer: event.answer, by: event.by }
                      : { how: "expired", at: event.at }
                    : { how: event.how, at: event.at },
              },
        ),
      };
    case "comment": {
      const { id, at, anchor, body, by } = event;
      return { ...run, comments: [...run.comments, { id, at, anchor, body, by }] };
    }
    case "usage":
      return {
        ...run,
        usage: {
          tokens: run.usage.tokens + event.tokens,
          cost: run.usage.cost + (event.cost ?? 0),
        },
      };
  }
};

const newRun = (id: string, at: number): RunState => ({
  id,
  status: "idle",
  startedAt: at,
  updatedAt: at,
  messages: [],
  plans: [],
  artifacts: [],
  requests: [],
  comments: [],
  usage: { tokens: 0, cost: 0 },
});

export const applyRunEvent = (state: RunsState, event: RunEvent): RunsState => {
  if (event.seq <= state.seq) return state;
  const run = state.runs.get(event.runId) ?? newRun(event.runId, event.at);
  return {
    seq: event.seq,
    runs: new Map(state.runs).set(event.runId, { ...change(run, event), updatedAt: event.at }),
  };
};

export interface OpenRequest extends RequestState {
  runId: string;
}

export const openRequests = (state: RunsState, now: number): OpenRequest[] =>
  [...state.runs.values()]
    .flatMap((run) => run.requests.map((entry) => ({ ...entry, runId: run.id })))
    .filter((entry) => isRequestOpen(entry, now))
    .toSorted((a, b) => a.at - b.at);

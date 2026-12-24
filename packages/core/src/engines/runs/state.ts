import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import type { ToolCallStatus } from "../../tool-call.ts";
import type {
  Actor,
  Anchor,
  Answer,
  ArtifactRef,
  ContextWindow,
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
  closed?: {
    how: "answered" | "expired" | "withdrawn";
    at: number;
    answer?: Answer;
    by?: Actor;
    delivered?: boolean;
  };
}

export interface RunComment {
  id: string;
  at: number;
  anchor: Anchor;
  body: string;
  by: Actor;
  resolved?: { at: number; by: Actor };
}

export interface Takeover {
  by: Actor;
  at: number;
  returned?: { at: number; by?: Actor; note?: string };
}

export interface RunUsage {
  tokens: number;
  costs: Readonly<Record<string, number>>;
  context?: ContextWindow;
}

export interface StatusChange {
  status: RunStatus;
  at: number;
}

export interface ToolCallTiming {
  id: string;
  statuses: readonly StatusChange[];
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
  takeovers: readonly Takeover[];
  usage: RunUsage;
  statuses: readonly StatusChange[];
  toolCalls: readonly ToolCallTiming[];
}

export interface RunsState {
  seq: number;
  time: number;
  runs: ReadonlyMap<string, RunState>;
}

export const noRuns: RunsState = { seq: 0, time: 0, runs: new Map() };

const ended: ReadonlySet<RunStatus> = new Set(["done", "failed", "canceled"]);

export const isRunEnded = (status: RunStatus) => ended.has(status);

const runStatusOf = {
  preparing: "running",
  waiting: "waiting",
  running: "running",
  done: "done",
  failed: "failed",
  denied: "canceled",
  canceled: "canceled",
} as const satisfies Record<ToolCallStatus, RunStatus>;

const withStatus = (
  statuses: readonly StatusChange[],
  status: RunStatus,
  at: number,
): readonly StatusChange[] => {
  const last = statuses.at(-1);
  if (last?.status === status) return statuses;
  const before = last?.at === at ? statuses.slice(0, -1) : statuses;
  return before.at(-1)?.status === status ? before : [...before, { status, at }];
};

const put = <T>(list: readonly T[], item: T, same: (other: T) => boolean): readonly T[] => {
  const index = list.findIndex(same);
  return index === -1 ? [...list, item] : list.with(index, item);
};

const changedParts = (change: MessageChange): readonly MessagePart[] => {
  if (change.type === "messages") return change.messages.flatMap(({ parts }) => parts);
  if (change.type === "message") return change.message.parts;
  return change.type === "part" ? [change.part] : [];
};

const timeToolCalls = (
  known: readonly ToolCallTiming[],
  parts: readonly MessagePart[],
  at: number,
): readonly ToolCallTiming[] =>
  parts.reduce((timings, part) => {
    if (part.type !== "tool-call") return timings;
    const status = runStatusOf[part.status];
    const index = timings.findLastIndex(({ id }) => id === part.id);
    const statuses = timings[index]?.statuses ?? [];
    const last = statuses.at(-1);
    if (last && isRunEnded(last.status) && !isRunEnded(status)) return timings;
    const next = withStatus(statuses, status, at);
    if (next === statuses) return timings;
    const timing = { id: part.id, statuses: next };
    return index === -1 ? [...timings, timing] : timings.with(index, timing);
  }, known);

const extend = (part: MessagePart, delta: string, done: boolean): MessagePart =>
  part.type === "tool-call"
    ? { ...part, input: part.input + delta }
    : "text" in part
      ? { ...part, text: part.text + delta, streaming: !done }
      : part;

const changeMessages = (
  messages: readonly ChatMessage[],
  change: MessageChange,
): readonly ChatMessage[] => {
  if (change.type === "messages") return change.messages;
  if (change.type === "removed") return messages.filter(({ id }) => id !== change.messageId);
  if (change.type === "message")
    return put(messages, change.message, ({ id }) => id === change.message.id);
  const index = messages.findLastIndex(({ id }) => id === change.messageId);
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

export const addCosts = (a: RunUsage["costs"], b: RunUsage["costs"]): RunUsage["costs"] =>
  Object.entries(b).reduce(
    (sum, [currency, amount]) => ({ ...sum, [currency]: (sum[currency] ?? 0) + amount }),
    a,
  );

const hasSameSteps = (a: readonly RunPlanStep[], b: readonly RunPlanStep[]) =>
  a.length === b.length &&
  a.every(({ id, label }, index) => id === b[index]!.id && label === b[index]!.label);

const contentOf = (part: MessagePart) =>
  part.type === "tool-call" ? [part.tool, part.input] : ["text" in part ? part.text : part.url];

const shownFor = ({ request }: RequestState, messages: readonly ChatMessage[]) => {
  if (request.kind !== "approval") return "";
  const { about, toolCallId } = request;
  return JSON.stringify(
    messages.flatMap(({ id, parts }) =>
      parts
        .filter(
          (part) =>
            part.id === toolCallId ||
            (about?.type === "message" &&
              about.messageId === id &&
              (about.partId === undefined || about.partId === part.id)),
        )
        .map(contentOf),
    ),
  );
};

const withdrawOpen = (
  requests: readonly RequestState[],
  at: number,
  isGone: (entry: RequestState) => boolean = () => true,
) =>
  requests.map((entry) =>
    entry.closed || !isGone(entry)
      ? entry
      : { ...entry, closed: { how: "withdrawn" as const, at } },
  );

export const openTakeover = ({ takeovers }: Pick<RunState, "takeovers">): Takeover | undefined => {
  const last = takeovers.at(-1);
  return last?.returned ? undefined : last;
};

const endTakeover = (
  run: Pick<RunState, "takeovers">,
  returned: NonNullable<Takeover["returned"]>,
): readonly Takeover[] => {
  const open = openTakeover(run);
  return open ? run.takeovers.with(run.takeovers.length - 1, { ...open, returned }) : run.takeovers;
};

const labelIn = (plan: RunPlan | undefined, id: string) =>
  plan?.steps.find((step) => step.id === id)?.label;

const isAboutOlderPlan = ({ request }: RequestState, plans: readonly RunPlan[]) => {
  const about = request.kind === "approval" ? request.about : undefined;
  const latest = plans.at(-1);
  if (!latest || (about?.type !== "plan" && about?.type !== "plan-step")) return false;
  if (about.version >= latest.version) return false;
  if (about.type === "plan") return true;
  const asked = plans.find(({ version }) => version === about.version);
  return labelIn(asked, about.stepId) !== labelIn(latest, about.stepId);
};

const change = (run: RunState, event: RunEvent, time: number): RunState => {
  switch (event.type) {
    case "run.started": {
      const { reason: _, ...rest } = run;
      return {
        ...rest,
        agentId: event.agentId,
        title: event.title,
        status: "running",
        ...(event.parentId === undefined ? {} : { parentId: event.parentId }),
      };
    }
    case "run.titled":
      return { ...run, title: event.title };
    case "run.status": {
      const { reason: _, ...rest } = run;
      return {
        ...rest,
        status: event.status,
        ...(event.reason === undefined ? {} : { reason: event.reason }),
        requests: isRunEnded(event.status) ? withdrawOpen(run.requests, event.at) : run.requests,
        takeovers: isRunEnded(event.status) ? endTakeover(run, { at: event.at }) : run.takeovers,
      };
    }
    case "message": {
      const messages = changeMessages(run.messages, event.change);
      return {
        ...run,
        messages,
        toolCalls:
          messages === run.messages
            ? run.toolCalls
            : timeToolCalls(run.toolCalls, changedParts(event.change), time),
        requests: withdrawOpen(
          run.requests,
          event.at,
          (entry) => shownFor(entry, run.messages) !== shownFor(entry, messages),
        ),
      };
    }
    case "plan": {
      const latest = run.plans.at(-1);
      const plan = { version: event.version, at: event.at, steps: event.steps };
      if (latest && event.version < latest.version) return run;
      if (latest?.version === event.version && !hasSameSteps(latest.steps, event.steps)) return run;
      const plans = put(run.plans, plan, ({ version }) => version === event.version);
      return {
        ...run,
        plans,
        requests: withdrawOpen(run.requests, event.at, (entry) => isAboutOlderPlan(entry, plans)),
      };
    }
    case "artifact": {
      const { artifact } = event;
      return run.artifacts.some(
        ({ id, version }) => id === artifact.id && version === artifact.version,
      )
        ? run
        : { ...run, artifacts: [...run.artifacts, artifact] };
    }
    case "request": {
      const { request, at, expiresAt } = event;
      if (run.requests.some((entry) => entry.request.id === request.id)) return run;
      const asked = { request, at, ...(expiresAt === undefined ? {} : { expiresAt }) };
      return {
        ...run,
        requests: [
          ...run.requests,
          ...withdrawOpen(
            [asked],
            at,
            (entry) => isRunEnded(run.status) || isAboutOlderPlan(entry, run.plans),
          ),
        ],
      };
    }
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
    case "request.delivered":
    case "request.undelivered":
      return {
        ...run,
        requests: run.requests.map((entry) =>
          entry.request.id === event.requestId &&
          entry.closed?.how === "answered" &&
          entry.closed.delivered === undefined
            ? {
                ...entry,
                closed: { ...entry.closed, delivered: event.type === "request.delivered" },
              }
            : entry,
        ),
      };
    case "comment": {
      const { id, at, anchor, body, by } = event;
      const comment = { id, at, anchor, body, by };
      return run.comments.some((known) => known.id === id)
        ? run
        : { ...run, comments: [...run.comments, comment] };
    }
    case "comment.resolved":
      return {
        ...run,
        comments: run.comments.map((comment) =>
          comment.id === event.commentId && !comment.resolved
            ? { ...comment, resolved: { at: event.at, by: event.by } }
            : comment,
        ),
      };
    case "comment.reopened":
      return {
        ...run,
        comments: run.comments.map((comment) => {
          if (comment.id !== event.commentId) return comment;
          const { resolved: _, ...open } = comment;
          return open;
        }),
      };
    case "control.taken": {
      const { by, at } = event;
      return { ...run, takeovers: [...endTakeover(run, { at, by }), { by, at }] };
    }
    case "control.returned": {
      const { by, at, note } = event;
      return {
        ...run,
        takeovers: endTakeover(run, { at, by, ...(note === undefined ? {} : { note }) }),
      };
    }
    case "usage": {
      const { tokens = 0, cost, totalCost, context } = event;
      const costs = cost
        ? addCosts(run.usage.costs, { [cost.currency]: cost.amount })
        : run.usage.costs;
      return {
        ...run,
        usage: {
          ...run.usage,
          tokens: run.usage.tokens + tokens,
          costs: totalCost ? { ...costs, [totalCost.currency]: totalCost.amount } : costs,
          ...(context === undefined ? {} : { context }),
        },
      };
    }
    default:
      return run;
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
  takeovers: [],
  usage: { tokens: 0, costs: {} },
  statuses: [],
  toolCalls: [],
});

export const applyRunEvent = (state: RunsState, event: RunEvent): RunsState => {
  if (event.seq <= state.seq) return state;
  const time = Math.max(state.time, event.at);
  const run = change(state.runs.get(event.runId) ?? newRun(event.runId, event.at), event, time);
  return {
    seq: event.seq,
    time,
    runs: new Map(state.runs).set(event.runId, {
      ...run,
      updatedAt: event.at,
      statuses: withStatus(run.statuses, run.status, time),
    }),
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

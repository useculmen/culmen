import {
  answerValue,
  formFrom,
  messageChanges,
  planChanges,
  questionFrom,
  type PlanEntry,
  type RunChange,
} from "../engines/runs/changes.ts";
import {
  ancestorsOf,
  isRequestOpen,
  isRunEnded,
  type Answer,
  type ApprovalRequest,
  type ArtifactRef,
  type RequestState,
  type RunLog,
  type RunPort,
  type RunRequest,
  type RunState,
  type RunStatus,
} from "../engines/runs/index.ts";
import { patch } from "../message-fold.ts";
import type { FormField } from "../request-form.ts";
import type { ChatMessage } from "../message-parts.ts";
import { applyJsonPatch, type JsonPatchOperation } from "../json-patch.ts";
import { applyAgUiEvent, type AgUiEvent, type AgUiInterrupt, type AgUiMessage } from "./ag-ui.ts";
import { createNewIds } from "../new-ids.ts";

export interface AgUiRunEvent extends AgUiEvent {
  readonly timestamp?: number;
  readonly threadId?: string;
  readonly runId?: string;
  readonly parentRunId?: string;
  readonly subagentRunId?: string;
  readonly parentSubagentRunId?: string;
  readonly description?: string;
  readonly snapshot?: unknown;
  readonly activityType?: string;
  readonly patch?: unknown;
  readonly replace?: boolean;
  readonly usage?: readonly {
    readonly inputTokens?: number;
    readonly outputTokens?: number;
    readonly totalTokens?: number;
  }[];
  readonly messages?: readonly (AgUiMessage & { readonly subagentRunId?: string })[];
}

export interface AgUiShared {
  plan?: readonly PlanEntry[];
  artifacts?: readonly ArtifactRef[];
}

export interface AgUiStreamOptions {
  agentId: string;
  title: string;
  state?: unknown;
  readState?: (state: unknown) => AgUiShared;
  readActivity?: (type: string, content: unknown) => AgUiShared;
  describe?: (interrupt: AgUiInterrupt) => Partial<Omit<ApprovalRequest, "kind" | "id" | "source">>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const approvalField = ({ reason, responseSchema }: AgUiInterrupt): string | true | undefined => {
  if (responseSchema === undefined) return reason === "confirmation" ? true : "approved";
  if (responseSchema.type === "boolean") return true;
  if (!isRecord(responseSchema.properties)) return undefined;
  if (Object.hasOwn(responseSchema.properties, "approved")) return "approved";
  const [field, second] = Object.entries(responseSchema.properties);
  return field && !second && isRecord(field[1]) && field[1].type === "boolean"
    ? field[0]
    : undefined;
};

const needsForm = ([field]: readonly FormField[]) =>
  field !== undefined &&
  (!["text", "choice", "choices"].includes(field.type) ||
    (field.min ?? 0) > 1 ||
    field.max !== undefined ||
    field.pattern !== undefined);

const requestFrom = (
  id: string,
  interrupt: AgUiInterrupt,
  run: RunState | undefined,
  describe: AgUiStreamOptions["describe"],
  source: Record<string, unknown>,
): RunRequest => {
  const { message, reason, toolCallId, responseSchema } = interrupt;
  const tool = run?.messages
    .flatMap(({ parts }) => parts)
    .find((part) => part.type === "tool-call" && part.id === toolCallId);
  const title = message ?? (tool?.type === "tool-call" ? tool.tool : undefined) ?? reason ?? id;
  const approves = approvalField(interrupt);
  const fields = approves === undefined ? formFrom(responseSchema) : undefined;
  const question =
    approves === undefined && (!fields || !needsForm(fields))
      ? questionFrom(responseSchema)
      : undefined;
  const call = toolCallId === undefined ? {} : { toolCallId };
  if (question)
    return {
      kind: "question",
      id,
      title,
      ...question,
      ...call,
      source: { ...question.source, ...source },
    };
  if (fields) return { kind: "form", id, title, fields, ...call, source };
  return {
    kind: "approval",
    id,
    title,
    effect: "consequential",
    ...call,
    ...describe?.(interrupt),
    ...(approves === undefined ? { options: [] } : {}),
    source: { ...source, ...(approves === undefined ? {} : { approves }) },
  };
};

const isGranted = (request: RunRequest, answer: Answer) => {
  if (answer.kind === "approval") return answer.decision === "approve";
  if (answer.kind === "form") return answer.values !== undefined;
  return request.kind === "question" && answerValue(request, answer) !== undefined;
};

interface Activity {
  type: string;
  content: unknown;
}

interface Kept {
  shared: unknown;
  activities: ReadonlyMap<string, Activity>;
}

const hasToolCall = (run: RunState | undefined, toolCallId: string) =>
  run?.messages.some(({ parts }) =>
    parts.some(({ type, id }) => type === "tool-call" && id === toolCallId),
  ) ?? false;

const withDecisions = (
  messages: readonly ChatMessage[],
  before: readonly ChatMessage[],
): ChatMessage[] => {
  const asked = new Map(
    before.flatMap(({ parts }) =>
      parts.flatMap((part) =>
        part.type === "tool-call" && part.approval ? [[part.id, part] as const] : [],
      ),
    ),
  );
  return messages.map((message) => ({
    ...message,
    parts: message.parts.map((part) => {
      const known = part.type === "tool-call" ? asked.get(part.id) : undefined;
      if (!known?.approval || part.type !== "tool-call") return part;
      if (known.status === "denied") return known;
      return {
        ...part,
        approval: known.approval,
        status: part.status === "running" ? known.status : part.status,
      };
    }),
  }));
};

const tokensIn = (usage: AgUiRunEvent["usage"] = []) =>
  usage.reduce(
    (sum, { totalTokens, inputTokens = 0, outputTokens = 0 }) =>
      sum + (totalTokens ?? inputTokens + outputTokens),
    0,
  );

const changed = (value: unknown, change: unknown) => {
  try {
    return applyJsonPatch(value, change as readonly JsonPatchOperation[]);
  } catch {
    return undefined;
  }
};

export const createAgUiStream = (
  log: RunLog,
  { agentId, title, state: startState, readState, readActivity, describe }: AgUiStreamOptions,
): ((event: AgUiRunEvent) => void) => {
  let kept: Kept = { shared: startState, activities: new Map() };
  const keptBefore = new Map<string, Kept>();
  let threadId: string | undefined;
  let runId = "";
  let prefix = "";
  let count = 0;
  let isOver = false;

  const runOf = (id: string) => log.state().runs.get(id);

  const loggedIn = (id: string) =>
    log
      .events()
      .filter(
        (event) =>
          !("by" in event) &&
          event.id.startsWith(`${id}/`) &&
          /^\d+\.(\d+|start)$/.test(event.id.slice(id.length + 1)),
      );

  const begin = (event: AgUiRunEvent) => {
    threadId = event.threadId ?? event.runId ?? "";
    runId = event.runId ?? "";
    kept = keptBefore.get(runId) ?? kept;
    keptBefore.set(runId, kept);
    const logged = loggedIn(runId);
    isOver = logged.some(({ type, runId: id }) => type === "run.status" && id === threadId);
    prefix = `${runId}/${logged.filter(({ id }) => id.endsWith(".start")).length}`;
    count = 0;
    return isOver ? undefined : logged[0];
  };

  const track = (event: AgUiRunEvent) => {
    const { type, messageId = "" } = event;
    const activity = kept.activities.get(messageId);
    const remember = (next: Activity) =>
      (kept = { ...kept, activities: new Map(kept.activities).set(messageId, next) });
    if (type === "STATE_SNAPSHOT") kept = { ...kept, shared: event.snapshot };
    if (type === "STATE_DELTA") kept = { ...kept, shared: changed(kept.shared, event.delta) };
    if (type === "ACTIVITY_SNAPSHOT" && (event.replace !== false || !activity))
      remember({ type: event.activityType ?? "", content: event.content });
    if (type === "ACTIVITY_DELTA" && activity)
      remember({ ...activity, content: changed(activity.content, event.patch) });
  };

  const isThread = (id: string) =>
    log.events().some((event) => event.runId === id && event.id.endsWith(".start"));

  const subagentsOf = (root: string) =>
    [...log.state().runs.keys()].filter((id) => {
      const above = [id, ...ancestorsOf(log.state(), id)];
      const end = above.indexOf(root);
      return end > 0 && !above.slice(0, end).some(isThread);
    });

  const ownerOf = (root: string, { subagentRunId, toolCallId }: AgUiRunEvent) =>
    subagentRunId ??
    (toolCallId === undefined
      ? undefined
      : subagentsOf(root).find((id) => hasToolCall(runOf(id), toolCallId))) ??
    root;

  const receive = (event: AgUiRunEvent) => {
    const first = event.type === "RUN_STARTED" ? begin(event) : undefined;
    if (threadId === undefined) return;
    const root = threadId;
    track(event);
    if (isOver) return;

    const report = (target: string, changes: readonly RunChange[]) => {
      for (const change of changes) {
        const isStart = change.type === "run.started" && target === root;
        log.report({
          id: isStart ? `${prefix}.start` : `${prefix}.${(count += 1)}`,
          runId: target,
          ...(event.timestamp === undefined ? {} : { at: event.timestamp }),
          ...change,
        });
      }
    };
    const rewind = (seq: number) => {
      const before = log.stateAt(seq - 1).runs;
      const touched = new Set(loggedIn(runId).map((logged) => logged.runId));
      for (const id of touched)
        report(id, [
          {
            type: "message",
            change: { type: "messages", messages: before.get(id)?.messages ?? [] },
          },
        ]);
    };
    const say = (target: string, change: AgUiEvent) => {
      const messages = runOf(target)?.messages ?? [];
      report(target, messageChanges(messages, applyAgUiEvent(messages, change)));
    };
    const enter = (target: string, status: RunStatus, reason?: string) =>
      report(target, [{ type: "run.status", status, ...(reason === undefined ? {} : { reason }) }]);
    const show = (target: string, { plan, artifacts = [] }: AgUiShared) => {
      if (plan) report(target, planChanges(runOf(target), plan));
      const known = runOf(target)?.artifacts ?? [];
      report(
        target,
        artifacts
          .filter(
            ({ id, version }) => !known.some((old) => old.id === id && old.version === version),
          )
          .map((artifact) => ({ type: "artifact", artifact })),
      );
    };
    const spend = () => {
      const tokens = tokensIn(event.usage);
      if (tokens > 0) report(root, [{ type: "usage", tokens }]);
    };

    const resolve = (run: RunState) => {
      for (const { request, closed } of run.requests) {
        if (request.source?.threadId !== root) continue;
        if (!closed)
          report(run.id, [{ type: "request.closed", requestId: request.id, how: "withdrawn" }]);
        const { toolCallId } = request;
        if (toolCallId === undefined || !closed?.answer) continue;
        const status = isGranted(request, closed.answer) ? "running" : "denied";
        const messages = runOf(run.id)!.messages;
        report(
          run.id,
          messageChanges(
            messages,
            patch(messages, "tool-call", toolCallId, (call) =>
              call.status === "waiting" ? { ...call, status } : call,
            ),
          ),
        );
      }
    };

    const close = (status: RunStatus, change: AgUiEvent) => {
      for (const id of subagentsOf(root)) {
        if (isRunEnded(runOf(id)!.status)) continue;
        say(id, change);
        enter(id, status);
      }
    };

    const target = ownerOf(root, event);
    switch (event.type) {
      case "RUN_STARTED": {
        if (first) rewind(first.seq);
        const parentId =
          event.parentRunId === undefined
            ? undefined
            : loggedIn(event.parentRunId).find(({ id }) => id.endsWith(".start"))?.runId;
        for (const run of log.state().runs.values()) resolve(run);
        for (const id of subagentsOf(root))
          if (runOf(id)!.status === "waiting") enter(id, "running");
        report(root, [
          {
            type: "run.started",
            agentId,
            title: runOf(root)?.title ?? title,
            ...(parentId === undefined || parentId === root ? {} : { parentId }),
          },
        ]);
        return;
      }
      case "SUBAGENT_STARTED": {
        const name = event.name ?? target;
        report(target, [
          {
            type: "run.started",
            agentId: name,
            title: event.description ?? name,
            parentId: event.parentSubagentRunId ?? root,
          },
        ]);
        return;
      }
      case "SUBAGENT_FINISHED":
        say(target, { type: "RUN_FINISHED" });
        enter(target, event.outcome?.type === "suspended" ? "waiting" : "done");
        return;
      case "SUBAGENT_ERROR":
        say(target, { type: "RUN_ERROR", message: event.message ?? "" });
        enter(target, "failed", event.message);
        return;
      case "RUN_FINISHED": {
        spend();
        const interrupts = event.outcome?.interrupts ?? [];
        const status =
          interrupts.length > 0
            ? "waiting"
            : event.outcome?.type === "cancelled"
              ? "canceled"
              : "done";
        const asked = interrupts.map((interrupt) => {
          const id = interrupt.subagentRunId ?? root;
          const isUsed = runOf(id)?.requests.some(({ request }) => request.id === interrupt.id);
          return { id, requestId: isUsed ? `${runId}/${interrupt.id}` : interrupt.id, interrupt };
        });
        for (const id of new Set([root, ...asked.map((entry) => entry.id)])) {
          const own = asked.filter((entry) => entry.id === id);
          say(id, {
            type: "RUN_FINISHED",
            outcome: {
              type: "interrupt",
              interrupts: own.map(({ interrupt, requestId }) => ({ ...interrupt, id: requestId })),
            },
          });
          enter(id, status);
        }
        if (status !== "waiting") close(status, { type: "RUN_FINISHED" });
        const together = asked.map(({ id, requestId }) => [id, requestId]);
        for (const { id, requestId, interrupt } of asked) {
          const expiresAt = Date.parse(interrupt.expiresAt ?? "");
          const source = { threadId: root, interruptId: interrupt.id, together };
          report(id, [
            {
              type: "request",
              request: requestFrom(requestId, interrupt, runOf(id), describe, source),
              ...(Number.isNaN(expiresAt) ? {} : { expiresAt }),
            },
          ]);
        }
        return;
      }
      case "RUN_ERROR":
        spend();
        say(root, event);
        enter(root, "failed", event.message);
        close("canceled", event);
        return;
      case "MESSAGES_SNAPSHOT": {
        const messagesIn = event.messages ?? [];
        const callers = new Map(
          messagesIn.flatMap(({ subagentRunId, toolCalls = [] }) =>
            toolCalls.map(({ id }) => [id, subagentRunId] as const),
          ),
        );
        const groups = Map.groupBy(
          messagesIn,
          ({ subagentRunId, toolCallId }) => subagentRunId ?? callers.get(toolCallId ?? "") ?? root,
        );
        for (const [id, messages] of groups) {
          const known = runOf(id)?.messages ?? [];
          const after = withDecisions(applyAgUiEvent([], { type: event.type, messages }), known);
          if (JSON.stringify(after) !== JSON.stringify(known))
            report(id, [{ type: "message", change: { type: "messages", messages: after } }]);
        }
        return;
      }
      case "STATE_SNAPSHOT":
      case "STATE_DELTA":
        if (readState && kept.shared !== undefined) show(root, readState(kept.shared));
        return;
      case "ACTIVITY_SNAPSHOT":
      case "ACTIVITY_DELTA": {
        const activity = kept.activities.get(event.messageId ?? "");
        if (activity?.content !== undefined && readActivity)
          show(target, readActivity(activity.type, activity.content));
        return;
      }
      default:
        say(target, event);
    }
  };
  return receive;
};

export interface AgUiResume {
  interruptId: string;
  status: "resolved" | "cancelled";
  payload?: unknown;
}

export interface AgUiPortOptions {
  resume: (input: { threadId: string; resume: AgUiResume[] }) => Promise<void> | void;
  cancel?: (runId: string) => Promise<void> | void;
  payload?: (request: RunRequest, answer: Answer) => unknown;
}

const payloadOf = (request: RunRequest, answer: Answer): unknown => {
  if (answer.kind === "question")
    return request.kind === "question" ? answerValue(request, answer) : undefined;
  if (answer.kind === "form") return answer.values;
  const approves = request.source?.approves;
  const approved = answer.decision === "approve";
  if (approves === true) return approved;
  return typeof approves === "string"
    ? { [approves]: approved, ...(answer.note ? { feedback: answer.note } : {}) }
    : undefined;
};

const resumeOf = (
  { request, closed }: RequestState,
  read: NonNullable<AgUiPortOptions["payload"]>,
): AgUiResume => {
  const interruptId = String(request.source?.interruptId);
  const payload =
    closed?.how === "answered" && closed.answer ? read(request, closed.answer) : undefined;
  return payload === undefined
    ? { interruptId, status: "cancelled" }
    : { interruptId, status: "resolved", payload };
};

const longestTimer = 2 ** 31 - 1;

export const createAgUiPort = (
  log: RunLog,
  { resume, cancel, payload = payloadOf }: AgUiPortOptions,
): RunPort => {
  const newId = createNewIds();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const entryOf = (runId: string, requestId: string) =>
    log
      .state()
      .runs.get(runId)
      ?.requests.find(({ request }) => request.id === requestId);

  const hasMovedOn = (threadId: string, runId: string, requestId: string) => {
    const events = log.events();
    return (
      events.findLastIndex((event) => event.runId === threadId && event.type === "run.started") >
      events.findIndex(
        (event) =>
          event.runId === runId && event.type === "request" && event.request.id === requestId,
      )
    );
  };

  const flush = async (threadId: string, runId: string, requestId: string): Promise<void> => {
    clearTimeout(timers.get(threadId));
    timers.delete(threadId);
    if (hasMovedOn(threadId, runId, requestId)) return;
    const together = entryOf(runId, requestId)!.request.source!.together as [string, string][];
    const asked = together.flatMap(([id, asks]) => entryOf(id, asks) ?? []);
    if (asked.length < together.length) return;
    const now = Date.now();
    const open = asked.filter((entry) => isRequestOpen(entry, now));
    if (open.length === 0) {
      for (const [index, { closed, request }] of asked.entries())
        if (closed?.how === "answered" && !closed.delivered)
          log.report({
            id: `resume/${newId()}`,
            runId: together[index]![0],
            type: "request.delivered",
            requestId: request.id,
          });
      return resume({ threadId, resume: asked.map((entry) => resumeOf(entry, payload)) });
    }
    const last = Math.max(...open.map(({ expiresAt = Infinity }) => expiresAt));
    if (last === Infinity) return;
    const again = () =>
      flush(threadId, runId, requestId).catch((error: unknown) => {
        log.report({
          id: `resume/${newId()}`,
          runId: threadId,
          type: "run.status",
          status: "failed",
          reason: error instanceof Error ? error.message : String(error),
        });
      });
    timers.set(threadId, setTimeout(again, Math.min(last - now, longestTimer)));
  };

  return {
    supports: cancel ? ["answer", "cancel"] : ["answer"],
    send: async (command) => {
      const { runId } = command;
      if (command.type === "cancel" && cancel) return cancel(runId);
      if (command.type !== "answer") throw new Error(`AG-UI cannot ${command.type} a run.`);
      const entry = entryOf(runId, command.requestId);
      const threadId = entry?.request.source?.threadId;
      if (entry?.closed?.how !== "answered" || typeof threadId !== "string")
        throw new Error("Record the answer with decide() before you send it.");
      return flush(threadId, runId, command.requestId);
    },
  };
};

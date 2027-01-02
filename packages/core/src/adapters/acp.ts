import type { ActionEffect } from "../contract.ts";
import {
  answerValue,
  askedIn,
  messageChanges,
  planChanges,
  type RunChange,
} from "../engines/runs/changes.ts";
import {
  createRunLog,
  isRunEnded,
  type Answer,
  type ArtifactRef,
  type ApprovalOption,
  type ApprovalRequest,
  type RunLog,
  type RunPort,
  type RunRequest,
  type RequestState,
  type RunState,
  type RunStatus,
  type TextChange,
} from "../engines/runs/index.ts";
import {
  addFile,
  cancelCall,
  everyPart,
  endStreaming,
  grow,
  patch,
  startReasoning,
  startText,
  textAfterFiles,
  startToolCall,
} from "../message-fold.ts";
import { contentBlockFile, filesIn } from "../message-files.ts";
import type { ChatMessage, MessageFile, MessagePart } from "../message-parts.ts";
import type { PlanStepStatus } from "../plan.ts";
import { sameValue } from "../same-value.ts";
import { isToolCallSettled, type ToolCallStatus } from "../tool-call.ts";

import { joinReplay } from "./join-replay.ts";
import { createNewIds } from "../new-ids.ts";

type Nullable<T> = T | null | undefined;

export interface AcpToolCall {
  readonly toolCallId: string;
  readonly title?: Nullable<string>;
  readonly name?: Nullable<string>;
  readonly kind?: Nullable<string>;
  readonly status?: Nullable<string>;
  readonly content?: unknown;
  readonly rawInput?: unknown;
  readonly rawOutput?: unknown;
}

export interface AcpUpdate {
  readonly sessionUpdate: string;
}

export interface AcpNotification {
  readonly sessionId: string;
  readonly update: AcpUpdate;
}

export interface AcpPermissionRequest {
  readonly sessionId: string;
  readonly toolCall: AcpToolCall;
  readonly options: readonly {
    readonly optionId: string;
    readonly name: string;
    readonly kind: string;
  }[];
}

export interface AcpPermissionResponse {
  outcome: { outcome: "cancelled" } | { outcome: "selected"; optionId: string };
}

export interface AcpElicitationRequest {
  readonly mode: string;
  readonly message: string;
  readonly sessionId?: Nullable<string>;
  readonly requestedSchema?: unknown;
}

export type AcpElicitationResponse =
  | { action: "accept"; content?: Nullable<Record<string, string | number | boolean | string[]>> }
  | { action: "decline" | "cancel" };

export interface AcpClientOptions {
  agentId: string;
  title: string;
  connection?: AbortSignal;
  prompt: (input: {
    sessionId: string;
    prompt: { type: "text"; text: string }[];
  }) => Promise<{ stopReason: string }>;
  cancel?: (sessionId: string) => Promise<void> | void;
  elicit?: (request: AcpElicitationRequest) => Promise<AcpElicitationResponse>;
  describe?: (
    request: AcpPermissionRequest,
  ) => Partial<Omit<ApprovalRequest, "kind" | "id" | "source">>;
}

export interface AcpClient {
  prompt: (sessionId: string, text: string) => Promise<void>;
  load: (sessionId: string, load: () => Promise<unknown>) => Promise<void>;
  resume: (sessionId: string, resume: () => Promise<unknown>) => Promise<void>;
  update: (notification: AcpNotification) => void;
  requestPermission: (request: AcpPermissionRequest) => Promise<AcpPermissionResponse>;
  elicit: (request: AcpElicitationRequest) => Promise<AcpElicitationResponse>;
  port: RunPort;
}

interface AcpState {
  readonly state: string;
  readonly stopReason?: Nullable<string>;
  readonly error?: Nullable<{ readonly message?: string }>;
}

interface AcpFields extends Omit<AcpToolCall, "toolCallId"> {
  readonly toolCallId?: string;
  readonly messageId?: Nullable<string>;
  readonly entries?: readonly { readonly content: string; readonly status: string }[];
  readonly used?: number;
  readonly size?: number;
  readonly cost?: Nullable<{ readonly amount: number; readonly currency: string }>;
  readonly sessionId?: string;
  readonly description?: Nullable<string>;
  readonly state?: Nullable<AcpState | string>;
  readonly stopReason?: Nullable<string>;
  readonly senderSessionId?: Nullable<string>;
  readonly capabilities?: Nullable<{ readonly cancel?: unknown }>;
}

const planStatus: Record<string, PlanStepStatus> = {
  pending: "pending",
  in_progress: "running",
  completed: "done",
};

const toolStatuses: Record<string, ToolCallStatus> = {
  pending: "preparing",
  in_progress: "running",
  completed: "done",
  failed: "failed",
};

const effects: Record<string, ActionEffect> = {
  read: "read",
  search: "read",
  fetch: "read",
  think: "read",
  edit: "change",
  move: "change",
  switch_mode: "change",
};

const revise = "culmen:revise";

const source = { protocol: "acp" };

const currentUpdates: ReadonlySet<string> = new Set([
  "state_update",
  "usage_update",
  "session_info_update",
]);

const textIn = (content: unknown): string => {
  if (Array.isArray(content)) return content.map(textIn).join("");
  if (typeof content !== "object" || content === null) return "";
  if ("type" in content && content.type === "content" && "content" in content)
    return textIn(content.content);
  return "text" in content && typeof content.text === "string" ? content.text : "";
};

const contentFiles = (content: unknown, id: string): readonly MessageFile[] =>
  filesIn(
    (Array.isArray(content) ? content : [content]).map((item: unknown) =>
      typeof item === "object" && item !== null && "type" in item && item.type === "content"
        ? "content" in item && item.content
        : item,
    ),
    id,
    contentBlockFile,
  );

const saidParts = (id: string, content: unknown): MessagePart[] => {
  const files = contentFiles(content, id);
  const text = textIn(content);
  return [
    ...(text || files.length === 0 ? [{ type: "text" as const, id, text, streaming: false }] : []),
    ...files.map((file) => ({ type: "file" as const, ...file })),
  ];
};

const written = (value: unknown) =>
  value === undefined || value === null
    ? undefined
    : typeof value === "string"
      ? value
      : JSON.stringify(value);

const endState = (stopReason: Nullable<string>): RunStatus =>
  stopReason === "cancelled"
    ? "canceled"
    : stopReason === "end_turn"
      ? "done"
      : stopReason
        ? "failed"
        : "idle";

const endReason = ({ stopReason, error }: Pick<AcpState, "stopReason" | "error">) =>
  endState(stopReason) === "failed" ? (error?.message ?? stopReason ?? undefined) : undefined;

const endAll = (messages: readonly ChatMessage[], except?: string) =>
  messages.some(({ parts }) =>
    parts.some((part) => "streaming" in part && part.streaming && part.id !== except),
  )
    ? everyPart(messages, (part) => (part.id === except ? part : endStreaming(part)))
    : messages;

const withToolCall = (
  messages: readonly ChatMessage[],
  id: string,
  { title, name, status, content, rawInput, rawOutput }: Omit<AcpToolCall, "toolCallId">,
): readonly ChatMessage[] =>
  patch(startToolCall(messages, id, name ?? title ?? id, undefined), "tool-call", id, (part) => {
    const wanted = toolStatuses[status ?? ""];
    const isLateResult = part.status === "canceled" && wanted === "done";
    if (isToolCallSettled(part.status) && !isLateResult) return part;
    const next =
      wanted === undefined || (wanted === "preparing" && part.status !== wanted)
        ? part.status
        : wanted;
    const { output, files: earlier, ...rest } = part;
    const files = Array.isArray(content) ? contentFiles(content, id) : earlier;
    const said = textIn(content) || written(rawOutput) || output;
    return {
      ...rest,
      tool: name ?? part.tool,
      input: written(rawInput) ?? part.input,
      status: next,
      ...(next !== "failed" && said !== undefined ? { output: said } : {}),
      ...(files?.length ? { files } : {}),
      ...(next === "failed" ? { error: said ?? "" } : {}),
    };
  });

interface FileEdit {
  path: string;
  change?: TextChange;
}

const editsIn = (content: unknown): FileEdit[] =>
  Array.isArray(content)
    ? content.flatMap(
        (
          item: { type?: unknown; path?: unknown; oldText?: unknown; newText?: unknown } | null,
        ): FileEdit[] => {
          if (item?.type !== "diff" || typeof item.path !== "string") return [];
          const { path, oldText, newText } = item;
          if (typeof newText !== "string") return [{ path }];
          const before = typeof oldText === "string" ? { oldText } : {};
          return [{ path, change: { ...before, newText } }];
        },
      )
    : [];

const artifactsFrom = (
  known: readonly ArtifactRef[],
  edits: readonly FileEdit[],
): readonly ArtifactRef[] =>
  edits.reduce<readonly ArtifactRef[]>((made, { path, change }) => {
    const newest = [...known, ...made].findLast(({ id }) => id === path);
    if (!change || JSON.stringify(newest?.change) === JSON.stringify(change)) return made;
    const title = path.split(/[\\/]/).findLast(Boolean) ?? path;
    return [
      ...made,
      { id: path, version: (newest?.version ?? 0) + 1, kind: "code", title, change },
    ];
  }, []);

type Shown = Pick<AcpToolCall, "title" | "kind" | "content" | "rawInput">;

const shownBy = (before: Shown | undefined, { title, kind, content, rawInput }: Shown): Shown => ({
  title: title ?? before?.title,
  kind: kind ?? before?.kind,
  content: content ?? before?.content,
  rawInput: rawInput ?? before?.rawInput,
});

interface Feedback {
  text: string;
  comments: readonly string[];
}

const countPrompts = (messages: readonly ChatMessage[]) =>
  messages.reduce((count, { from }) => (from === "user" ? count + 1 : count), 0);

const keyOf = (runId: string, requestId: string) => JSON.stringify([runId, requestId]);

interface Replay {
  log: RunLog;
  client: AcpClient;
}

const createClient = (log: RunLog, options: AcpClientOptions): AcpClient => {
  const { agentId, title, connection, prompt, cancel, describe } = options;
  const waiting = new Map<
    string,
    {
      runId: string;
      requestId: string;
      toolCallId: string | undefined;
      settle: (answer?: Answer) => void;
    }
  >();
  const turns = new Set<string>();
  const stopped = new Set<string>();
  const shown = new Map<string, Shown>();
  const edits = new Map<string, readonly FileEdit[]>();
  const keptEdits = new Map<string, Set<string>>();
  const notes = new Map<string, Feedback[]>();
  const sentComments = new Set<string>();
  const cancelable = new Set<string>();
  const replays = new Set<Replay>();
  const synchronized = new Set<string>();
  const resumed = new Set<string>();
  const reported = new Set<string>();

  const isLost = () => connection?.aborted ?? false;

  const newId = createNewIds();

  const runOf = (id: string) => log.state().runs.get(id);

  const report = (runId: string, changes: readonly RunChange[]) => {
    for (const change of changes) log.report({ id: `acp/${newId()}`, runId, ...change });
    for (const { runId: owner, requestId, settle } of waiting.values())
      if (isWithdrawn(owner, requestId)) settle();
  };

  const enter = (runId: string, status: RunStatus, reason?: string) => {
    const run = runOf(runId);
    if (run?.status !== status || run.reason !== reason)
      report(runId, [{ type: "run.status", status, ...(reason === undefined ? {} : { reason }) }]);
  };

  const isWithdrawn = (runId: string, requestId: string) =>
    runOf(runId)?.requests.find(({ request }) => request.id === requestId)?.closed?.how ===
    "withdrawn";

  const ensure = (runId: string) => {
    if (runOf(runId)) return;
    report(runId, [{ type: "run.started", agentId, title }]);
    if (!turns.has(runId)) enter(runId, "idle");
  };

  const isUndelivered = (runId: string, { request, closed }: RequestState) =>
    closed?.how === "answered" &&
    closed.delivered === undefined &&
    !waiting.has(keyOf(runId, request.id));

  const dropAnswers = (runId: string) => {
    for (const entry of runOf(runId)?.requests ?? [])
      if (isUndelivered(runId, entry))
        report(runId, [{ type: "request.undelivered", requestId: entry.request.id }]);
    for (const { id, parentId } of log.state().runs.values())
      if (parentId === runId) dropAnswers(id);
  };

  const say = (
    runId: string,
    change: (messages: readonly ChatMessage[]) => readonly ChatMessage[],
  ) => {
    const messages = runOf(runId)?.messages ?? [];
    const changed = change(messages);
    if (countPrompts(changed) > countPrompts(messages)) dropAnswers(runId);
    report(runId, messageChanges(messages, changed));
  };

  const isActive = (runId: string) => {
    const status = runOf(runId)?.status;
    return status === "running" || status === "waiting";
  };

  const hear = (runId: string, { messageId, content, senderSessionId }: AcpFields) => {
    if (senderSessionId === runId) return;
    const id = messageId ?? newId();
    const sender = senderSessionId ? runOf(senderSessionId)?.agentId : undefined;
    const parts = saidParts(id, content);
    say(runId, (messages) => {
      const index = messages.findIndex((message) => message.id === id);
      const known = messages[index];
      if (!known)
        return [
          ...endAll(messages),
          { id, from: "user", ...(sender ? { author: sender } : {}), parts },
        ];
      return content === undefined ? messages : messages.with(index, { ...known, parts });
    });
  };

  const chunk = (
    runId: string,
    kind: "text" | "reasoning",
    from: ChatMessage["from"],
    { messageId, content }: AcpFields,
    author?: string,
  ) =>
    say(runId, (messages) => {
      const isLive = isActive(runId);
      const last = messages.at(-1);
      const open: MessagePart | undefined = last?.from === from ? last.parts.at(-1) : undefined;
      const next = newId();
      const [file] = kind === "text" ? contentFiles(content, next) : [];
      if (file) {
        const owner = messageId ?? (last?.from === from ? last.id : next);
        return addFile(endAll(messages), owner, from, author, file);
      }
      const isTaken = messages.some(({ parts }) =>
        parts.some((part) => part.id === messageId && part.type !== kind),
      );
      const base =
        (isTaken ? `${messageId}/${kind}` : messageId) ??
        (open?.type === kind && (open.streaming || !isLive)
          ? open.id
          : last && open?.type === "file" && from === "user"
            ? last.id
            : next);
      const id = kind === "text" ? textAfterFiles(messages, base, next) : base;
      const others = endAll(messages, id);
      const started =
        kind === "reasoning"
          ? startReasoning(others, id)
          : startText(others, id, from, author, base);
      const grown = grow(started, kind, id, textIn(content));
      return isLive ? grown : endAll(grown);
    });

  const settleAll = (runId: string) => {
    for (const { runId: owner, settle } of waiting.values()) if (owner === runId) settle();
  };

  const endTurn = (runId: string) => {
    withdrawUnasked(runId);
    dropAnswers(runId);
  };

  const finish = (runId: string, state: Pick<AcpState, "stopReason" | "error">) => {
    settleAll(runId);
    endTurn(runId);
    const status = endState(state.stopReason);
    say(runId, (messages) => {
      const settled = endAll(messages);
      return status === "canceled" ? everyPart(settled, cancelCall) : settled;
    });
    enter(runId, status, endReason(state));
  };

  const withdrawUnasked = (runId: string) => {
    for (const { request, closed } of runOf(runId)?.requests ?? [])
      if (!closed && !waiting.has(keyOf(runId, request.id)))
        report(runId, [{ type: "request.closed", requestId: request.id, how: "withdrawn" }]);
  };

  const isAsking = (runId: string) => [...waiting.values()].some((entry) => entry.runId === runId);

  const settleChildren = (parentId: string) => {
    for (const { id, parentId: parent } of log.state().runs.values()) {
      if (parent !== parentId) continue;
      if (!reported.has(id) && !isAsking(id)) {
        endTurn(id);
        if (isActive(id)) finish(id, {});
      }
      settleChildren(id);
    }
  };

  const deliverNotes = async (sessionId: string, stopReason: Nullable<string>) => {
    const told = notes.get(sessionId) ?? [];
    notes.delete(sessionId);
    if (told.length > 0 && stopReason !== "cancelled" && !stopped.has(sessionId))
      await deliver(sessionId, told);
  };

  const synchronize = (runId: string, state: AcpState) => {
    synchronized.add(runId);
    if (state.state === "requires_action") return enter(runId, "waiting");
    if (state.state !== "running" && state.state !== "idle") return;
    withdrawUnasked(runId);
    if (state.state === "running") return enter(runId, "running");
    dropAnswers(runId);
    const { status } = runOf(runId)!;
    if (!isRunEnded(status) && status !== "idle") finish(runId, state);
    if (resumed.delete(runId)) void deliverNotes(runId, state.stopReason).catch(() => undefined);
  };

  const announce = (parentId: string, fields: AcpFields) => {
    const { sessionId, title: name, description, capabilities } = fields;
    if (sessionId === undefined || typeof fields.state === "string") return;
    const { state } = fields;
    reported.add(sessionId);
    ensure(parentId);
    const known = runOf(sessionId);
    if (!known) {
      const label = name ?? sessionId;
      report(sessionId, [
        { type: "run.started", parentId, agentId: label, title: description ?? label },
      ]);
      if (!state) enter(sessionId, "idle");
    } else {
      const label = description ?? (known.title === known.agentId ? name : undefined);
      if (label && label !== known.title) report(sessionId, [{ type: "run.titled", title: label }]);
    }
    if (capabilities?.cancel) cancelable.add(sessionId);
    else if (capabilities !== undefined) cancelable.delete(sessionId);
    if (state === undefined) return;
    if (state?.state === "running") enter(sessionId, "running");
    else if (state?.state === "requires_action") enter(sessionId, "waiting");
    else finish(sessionId, state ?? {});
  };

  const show = (sessionId: string, toolCall: AcpToolCall) => {
    const key = keyOf(sessionId, toolCall.toolCallId);
    const before = shown.get(key);
    const after = shownBy(before, toolCall);
    shown.set(key, after);
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    for (const { runId, toolCallId, settle } of waiting.values())
      if (runId === sessionId && toolCallId === toolCall.toolCallId) settle();
  };

  const hasSucceeded = (runId: string, toolCallId: string) =>
    !!runOf(runId)?.messages.some(({ parts }) =>
      parts.some(
        (part) => part.type === "tool-call" && part.id === toolCallId && part.status === "done",
      ),
    );

  const keepEdits = (runId: string, toolCallId: string, content: unknown) => {
    const key = keyOf(runId, toolCallId);
    const given = editsIn(content);
    if (given.length > 0) edits.set(key, given);
    if (!hasSucceeded(runId, toolCallId)) return;
    const kept = keptEdits.get(key) ?? new Set<string>();
    keptEdits.set(key, kept);
    const added = (edits.get(key) ?? []).filter((edit) => !kept.has(JSON.stringify(edit)));
    for (const edit of added) kept.add(JSON.stringify(edit));
    report(
      runId,
      artifactsFrom(runOf(runId)?.artifacts ?? [], added).map((artifact) => ({
        type: "artifact",
        artifact,
      })),
    );
  };

  const update = ({ sessionId, update: given }: AcpNotification) => {
    const fields = given as AcpFields;
    if (isLost()) return;
    const replay = [...replays].find((entry) => entry.log.state().runs.has(sessionId));
    if (replay && !currentUpdates.has(given.sessionUpdate)) {
      if (fields.toolCallId !== undefined && given.sessionUpdate.startsWith("tool_call")) {
        const key = keyOf(sessionId, fields.toolCallId);
        shown.set(key, shownBy(shown.get(key), fields));
      }
      return replay.client.update({ sessionId, update: given });
    }
    if (given.sessionUpdate === "subagent_update") return announce(sessionId, fields);
    ensure(sessionId);
    switch (given.sessionUpdate) {
      case "user_message_chunk":
        return chunk(sessionId, "text", "user", fields);
      case "agent_message_chunk":
        return chunk(sessionId, "text", "assistant", fields);
      case "agent_thought_chunk":
        return chunk(sessionId, "reasoning", "assistant", fields);
      case "session_message":
        return hear(sessionId, fields);
      case "session_message_chunk":
        return chunk(sessionId, "text", "user", fields);
      case "tool_call":
      case "tool_call_update": {
        const { toolCallId } = fields;
        if (toolCallId === undefined) return;
        show(sessionId, { ...fields, toolCallId });
        say(sessionId, (messages) => withToolCall(endAll(messages), toolCallId, fields));
        return keepEdits(sessionId, toolCallId, fields.content);
      }
      case "plan":
        return report(
          sessionId,
          planChanges(
            runOf(sessionId),
            (fields.entries ?? []).map(({ content, status }) => ({
              label: content,
              status: planStatus[status] ?? "pending",
            })),
          ),
        );
      case "usage_update": {
        const { used, size, cost } = fields;
        return report(sessionId, [
          {
            type: "usage",
            ...(used === undefined || size === undefined ? {} : { context: { used, size } }),
            ...(cost && runOf(sessionId)?.parentId === undefined
              ? { totalCost: { amount: cost.amount, currency: cost.currency } }
              : {}),
          },
        ]);
      }
      case "state_update":
        if (typeof fields.state === "string")
          synchronize(sessionId, { state: fields.state, stopReason: fields.stopReason });
        return;
      case "session_info_update":
        if (fields.title) report(sessionId, [{ type: "run.titled", title: fields.title }]);
        return;
      default:
    }
  };

  const askedBefore = (runId: string, request: RunRequest) =>
    runOf(runId)?.requests.findLast(
      ({ request: before, closed }) =>
        !waiting.has(keyOf(runId, before.id)) &&
        sameValue({ ...before, id: "" }, { ...request, id: "" }) &&
        (!closed || (closed.how === "answered" && closed.delivered === undefined)),
    );

  const markDelivered = (runId: string, requestId: string) =>
    report(runId, [{ type: "request.delivered", requestId }]);

  const askOnce = async (runId: string, request: RunRequest, before: RequestState | undefined) => {
    const answer = before?.closed?.answer;
    if (!answer) return ask(runId, request);
    markDelivered(runId, request.id);
    return answer;
  };

  const ask = (runId: string, request: RunRequest) => {
    const { promise, resolve } = Promise.withResolvers<Answer | undefined>();
    const key = keyOf(runId, request.id);
    waiting.set(key, {
      runId,
      requestId: request.id,
      toolCallId: request.kind === "approval" ? request.toolCallId : undefined,
      settle: (answer) => {
        waiting.delete(key);
        if (!answer && !isWithdrawn(runId, request.id))
          report(runId, [{ type: "request.closed", requestId: request.id, how: "withdrawn" }]);
        if (![...waiting.values()].some((other) => other.runId === runId))
          if (runOf(runId)?.status === "waiting") enter(runId, "running");
        if (answer) markDelivered(runId, request.id);
        resolve(answer);
      },
    });
    enter(runId, "waiting");
    if (!runOf(runId)!.requests.some((entry) => entry.request.id === request.id))
      report(runId, [{ type: "request", request }]);
    return promise;
  };

  const newRequestId = (runId: string, id: string) =>
    runOf(runId)?.requests.some(({ request }) => request.id === id) ? `${id}/${newId()}` : id;

  const requestPermission = async (asked: AcpPermissionRequest): Promise<AcpPermissionResponse> => {
    const { sessionId, toolCall, options: offered } = asked;
    const { toolCallId } = toolCall;
    if (isLost()) return { outcome: { outcome: "cancelled" } };
    ensure(sessionId);
    show(sessionId, toolCall);
    const given = editsIn(toolCall.content);
    if (given.length > 0) edits.set(keyOf(sessionId, toolCallId), given);
    const known = shown.get(keyOf(sessionId, toolCallId))!;
    say(sessionId, (messages) => withToolCall(endAll(messages), toolCallId, toolCall));
    const plan = runOf(sessionId)?.plans.at(-1);
    const reject = offered.find(({ kind }) => kind === "reject_once");
    const canTell = runOf(sessionId)?.parentId === undefined;
    const paths = editsIn(known.content).map(({ path }) => path);
    const request: ApprovalRequest = {
      kind: "approval",
      id: newRequestId(sessionId, toolCallId),
      title: known.title ?? toolCall.name ?? toolCallId,
      effect: effects[known.kind ?? ""] ?? "consequential",
      toolCallId,
      ...(paths.length > 0 ? { description: paths.join("\n") } : {}),
      ...(known.kind === "switch_mode" && plan
        ? { about: { type: "plan", version: plan.version } }
        : {}),
      options: [
        ...offered.map(({ optionId, name, kind }): ApprovalOption => ({
          id: optionId,
          label: name,
          decision: kind.startsWith("allow") ? "approve" : "deny",
          ...(kind.endsWith("always") ? { lasting: true } : {}),
        })),
        ...(reject && canTell
          ? [{ id: revise, label: "Ask for changes", decision: "revise" } as const]
          : []),
      ],
      ...describe?.(asked),
      source: { ...source, shown: JSON.stringify([known.kind, known.content, known.rawInput]) },
    };
    const before = askedBefore(sessionId, request);
    for (const { request: other, closed } of runOf(sessionId)?.requests ?? [])
      if (
        !closed &&
        other.id !== before?.request.id &&
        other.kind === "approval" &&
        other.toolCallId === toolCallId &&
        !waiting.has(keyOf(sessionId, other.id))
      )
        report(sessionId, [{ type: "request.closed", requestId: other.id, how: "withdrawn" }]);
    const id = before?.request.id ?? request.id;
    const toolIs = (status: ToolCallStatus, extra: object = {}) =>
      say(sessionId, (messages) =>
        patch(messages, "tool-call", toolCallId, (part) =>
          isToolCallSettled(part.status) ? part : { ...part, status, ...extra },
        ),
      );
    toolIs("waiting", {
      approval: { id, ...(known.title ? { message: known.title } : {}) },
    });
    const answer = await askOnce(sessionId, { ...request, id }, before);
    if (answer?.kind !== "approval") {
      toolIs("denied");
      return { outcome: { outcome: "cancelled" } };
    }
    toolIs(answer.decision === "approve" ? "running" : "denied");
    if (answer.decision !== "approve" && canTell)
      tell(
        sessionId,
        answer.decision === "revise"
          ? feedback(sessionId, answer.note)
          : { text: answer.note ?? "", comments: [] },
      );
    const isNamed = answer.optionId !== undefined && answer.optionId !== revise;
    const optionId = isNamed || answer.decision === "approve" ? answer.optionId : reject?.optionId;
    return optionId === undefined
      ? { outcome: { outcome: "cancelled" } }
      : { outcome: { outcome: "selected", optionId } };
  };

  const deliver = (sessionId: string, told: readonly Feedback[]) => {
    for (const id of told.flatMap(({ comments }) => comments)) sentComments.add(id);
    return send(sessionId, told.map(({ text }) => text).join("\n"));
  };

  const tell = (sessionId: string, told: Feedback) => {
    if (!told.text) return;
    if (turns.has(sessionId) || resumed.has(sessionId))
      notes.set(sessionId, [...(notes.get(sessionId) ?? []), told]);
    else void deliver(sessionId, [told]).catch(() => undefined);
  };

  const feedback = (runId: string, note = ""): Feedback => {
    const run = runOf(runId);
    const plan = run?.plans.at(-1);
    if (!run || !plan) return { text: note, comments: [] };
    const queued = new Set(notes.get(runId)?.flatMap(({ comments }) => comments));
    const about = run.comments.flatMap(({ id, anchor, body, resolved }) => {
      if (resolved || sentComments.has(id) || queued.has(id)) return [];
      if (anchor.type === "plan") return [{ id, line: body }];
      if (anchor.type !== "plan-step") return [];
      const label = [plan, ...run.plans.filter(({ version }) => version === anchor.version)]
        .flatMap(({ steps }) => steps)
        .find((step) => step.id === anchor.stepId)?.label;
      return [{ id, line: label === undefined ? body : `${label}: ${body}` }];
    });
    const text = [note, ...about.map(({ line }) => line)].filter(Boolean).join("\n");
    return { text, comments: about.map(({ id }) => id) };
  };

  const elicit = async (asked: AcpElicitationRequest): Promise<AcpElicitationResponse> => {
    const { mode, message, sessionId, requestedSchema } = asked;
    const wanted = mode === "form" ? askedIn(requestedSchema) : undefined;
    if (!wanted || !sessionId) return options.elicit?.(asked) ?? { action: "cancel" };
    if (isLost()) return { action: "cancel" };
    ensure(sessionId);
    const request = {
      id: newRequestId(sessionId, `${wanted.kind}-${newId()}`),
      title: message,
      ...wanted,
      source: { ...wanted.source, ...source },
    };
    const before = askedBefore(sessionId, request);
    const id = before?.request.id ?? request.id;
    const answer = await askOnce(sessionId, { ...request, id }, before);
    if (!answer || answer.kind === "approval") return { action: "cancel" };
    const content =
      answer.kind === "form"
        ? answer.values
        : request.kind === "question"
          ? answerValue(request, answer)
          : undefined;
    return content === undefined
      ? { action: "decline" }
      : {
          action: "accept",
          content: content as Record<string, string | number | boolean | string[]>,
        };
  };

  const send = async (sessionId: string, text: string): Promise<void> => {
    turns.add(sessionId);
    resumed.delete(sessionId);
    stopped.delete(sessionId);
    ensure(sessionId);
    endTurn(sessionId);
    enter(sessionId, "running");
    say(sessionId, (messages) => {
      const id = newId();
      return [
        ...messages,
        { id, from: "user", parts: [{ type: "text", id, text, streaming: false }] },
      ];
    });
    let stopReason: string;
    try {
      ({ stopReason } = await prompt({ sessionId, prompt: [{ type: "text", text }] }));
      if (isLost()) return;
      finish(sessionId, { stopReason });
    } catch (error) {
      if (isLost()) throw error;
      finish(sessionId, {
        stopReason: "error",
        error: { message: error instanceof Error ? error.message : String(error) },
      });
      notes.delete(sessionId);
      throw error;
    } finally {
      turns.delete(sessionId);
    }
    await deliverNotes(sessionId, stopReason);
  };

  const synchronizeAfter = async (sessionId: string, run: () => Promise<unknown>) => {
    synchronized.delete(sessionId);
    if (isActive(sessionId) && !turns.has(sessionId)) resumed.add(sessionId);
    await run();
    if (isLost() || turns.has(sessionId) || !runOf(sessionId)) return;
    if (!synchronized.has(sessionId)) {
      withdrawUnasked(sessionId);
      if (isActive(sessionId) && !isAsking(sessionId)) {
        resumed.delete(sessionId);
        finish(sessionId, {});
      }
      if (!isActive(sessionId)) dropAnswers(sessionId);
    }
    if (!isActive(sessionId)) settleChildren(sessionId);
  };

  const keepReplay = (replayed: RunState, sessionId: string) => {
    const { id, parentId, agentId: name, messages, plans, artifacts } = replayed;
    if (runOf(id)) {
      if (replayed.title && replayed.title !== title && replayed.title !== runOf(id)!.title)
        report(id, [{ type: "run.titled", title: replayed.title }]);
      if (id !== sessionId && !isAsking(id) && !reported.has(id)) {
        if (replayed.status !== "waiting") withdrawUnasked(id);
        if (replayed.status !== "waiting" && replayed.status !== "running") dropAnswers(id);
        enter(id, replayed.status, replayed.reason);
      }
    } else {
      report(id, [
        {
          type: "run.started",
          agentId: name ?? agentId,
          title: replayed.title ?? title,
          ...(parentId === undefined ? {} : { parentId }),
        },
      ]);
      enter(id, replayed.status, replayed.reason);
    }
    if (id !== sessionId) reported.add(id);
    say(id, (known) => joinReplay(known, messages));
    const plan = plans.at(-1);
    if (plan)
      report(
        id,
        planChanges(
          runOf(id),
          plan.steps.map(({ label, status }) => ({ label, status })),
        ),
      );
    for (const artifact of artifacts) {
      const versions = (runOf(id)?.artifacts ?? []).filter((known) => known.id === artifact.id);
      if (versions.some(({ change }) => sameValue(change, artifact.change))) continue;
      const version = (versions.at(-1)?.version ?? 0) + 1;
      report(id, [{ type: "artifact", artifact: { ...artifact, version } }]);
    }
  };

  const load = (sessionId: string, run: () => Promise<unknown>) =>
    synchronizeAfter(sessionId, async () => {
      const replayLog = createRunLog({ now: () => 0 });
      replayLog.report({
        id: "replay",
        runId: sessionId,
        type: "run.started",
        agentId,
        title,
      });
      replayLog.report({ id: "idle", runId: sessionId, type: "run.status", status: "idle" });
      const replay = {
        log: replayLog,
        client: createClient(replayLog, { agentId, title, prompt }),
      };
      replays.add(replay);
      try {
        await run();
      } finally {
        replays.delete(replay);
      }
      if (!isLost())
        for (const replayed of replayLog.state().runs.values()) keepReplay(replayed, sessionId);
    });

  connection?.addEventListener("abort", () => waiting.clear(), { once: true });

  return {
    prompt: send,
    load,
    resume: synchronizeAfter,
    update,
    requestPermission,
    elicit,
    port: {
      supports: cancel ? ["answer", "cancel"] : ["answer"],
      send: async (command) => {
        const { runId } = command;
        if (command.type === "cancel" && cancel) {
          if (runOf(runId)?.parentId !== undefined && !cancelable.has(runId))
            throw new Error("The agent does not let you cancel this subagent.");
          stopped.add(runId);
          settleAll(runId);
          return cancel(runId);
        }
        if (command.type !== "answer")
          throw new Error(`Agent Client Protocol cannot ${command.type} a session.`);
        const closed = runOf(runId)?.requests.find(
          ({ request }) => request.id === command.requestId,
        )?.closed;
        if (closed?.how !== "answered" || !closed.answer)
          throw new Error("Record the answer with decide() before you send it.");
        const asking = waiting.get(keyOf(runId, command.requestId));
        if (!asking)
          throw new Error(
            "The agent does not wait for this answer now. It gets the answer if it asks again.",
          );
        asking.settle(closed.answer);
      },
    },
  };
};

export const createAcpClient = (log: RunLog, options: AcpClientOptions): AcpClient =>
  createClient(log, options);

import type { ActionEffect } from "../contract.ts";
import {
  answerValue,
  messageChanges,
  planChanges,
  questionFrom,
  type RunChange,
} from "../engines/runs/changes.ts";
import {
  ancestorsOf,
  type Answer,
  type ArtifactRef,
  type ApprovalOption,
  type ApprovalRequest,
  type QuestionRequest,
  type RunLog,
  type RunPort,
  type RunRequest,
  type RunStatus,
  type TextChange,
} from "../engines/runs/index.ts";
import {
  addFile,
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
import { isToolCallSettled, type ToolCallStatus } from "../tool-call.ts";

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
  readonly state?: Nullable<AcpState>;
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
    if (isToolCallSettled(part.status)) return part;
    const wanted = toolStatuses[status ?? ""];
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

const followedIn = new WeakMap<RunLog, Set<string>>();

const keyOf = (runId: string, requestId: string) => JSON.stringify([runId, requestId]);

export const createAcpClient = (
  log: RunLog,
  { agentId, title, prompt, cancel, elicit: elicitElsewhere, describe }: AcpClientOptions,
): AcpClient => {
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
  const replaying = new Set<string>();
  const followed = followedIn.get(log) ?? new Set<string>();
  followedIn.set(log, followed);

  const runOf = (id: string) => log.state().runs.get(id);

  const report = (runId: string, changes: readonly RunChange[]) => {
    followed.add(runId);
    for (const change of changes)
      log.report({ id: `acp/${log.state().seq + 1}`, runId, ...change });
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

  const say = (
    runId: string,
    change: (messages: readonly ChatMessage[]) => readonly ChatMessage[],
  ) => {
    const messages = runOf(runId)?.messages ?? [];
    report(runId, messageChanges(messages, change(messages)));
  };

  const isActive = (runId: string) => {
    const status = runOf(runId)?.status;
    return status === "running" || status === "waiting";
  };

  const hear = (runId: string, { messageId, content, senderSessionId }: AcpFields) => {
    if (senderSessionId === runId) return;
    const id = messageId ?? `message-${log.state().seq + 1}`;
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
      const next = `message-${log.state().seq + 1}`;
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

  const finish = (runId: string, state: Pick<AcpState, "stopReason" | "error">) => {
    settleAll(runId);
    say(runId, (messages) => endAll(messages));
    enter(runId, endState(state.stopReason), endReason(state));
  };

  const announce = (parentId: string, fields: AcpFields) => {
    const { sessionId, title: name, description, state, capabilities } = fields;
    if (sessionId === undefined) return;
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
    const isChild = given.sessionUpdate === "subagent_update";
    if (replaying.has(sessionId)) {
      if (isChild && fields.sessionId !== undefined) replaying.add(fields.sessionId);
      return;
    }
    if (isChild) return announce(sessionId, fields);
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
      case "session_info_update":
        if (fields.title) report(sessionId, [{ type: "run.titled", title: fields.title }]);
        return;
      default:
    }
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
        resolve(answer);
      },
    });
    enter(runId, "waiting");
    report(runId, [{ type: "request", request }]);
    return promise;
  };

  const newRequestId = (runId: string, id: string) =>
    runOf(runId)?.requests.some(({ request }) => request.id === id)
      ? `${id}/${log.state().seq + 1}`
      : id;

  const requestPermission = async (asked: AcpPermissionRequest): Promise<AcpPermissionResponse> => {
    const { sessionId, toolCall, options } = asked;
    const { toolCallId } = toolCall;
    ensure(sessionId);
    show(sessionId, toolCall);
    const given = editsIn(toolCall.content);
    if (given.length > 0) edits.set(keyOf(sessionId, toolCallId), given);
    const known = shown.get(keyOf(sessionId, toolCallId))!;
    const id = newRequestId(sessionId, toolCallId);
    const toolIs = (status: ToolCallStatus, extra: object = {}) =>
      say(sessionId, (messages) =>
        patch(messages, "tool-call", toolCallId, (part) =>
          isToolCallSettled(part.status) ? part : { ...part, status, ...extra },
        ),
      );
    say(sessionId, (messages) => withToolCall(endAll(messages), toolCallId, toolCall));
    toolIs("waiting", {
      approval: { id, ...(known.title ? { message: known.title } : {}) },
    });
    const plan = runOf(sessionId)?.plans.at(-1);
    const reject = options.find(({ kind }) => kind === "reject_once");
    const canTell = runOf(sessionId)?.parentId === undefined;
    const paths = editsIn(known.content).map(({ path }) => path);
    const answer = await ask(sessionId, {
      kind: "approval",
      id,
      title: known.title ?? toolCall.name ?? toolCallId,
      effect: effects[known.kind ?? ""] ?? "consequential",
      toolCallId,
      ...(paths.length > 0 ? { detail: paths.join("\n") } : {}),
      ...(known.kind === "switch_mode" && plan
        ? { about: { type: "plan", version: plan.version } }
        : {}),
      options: [
        ...options.map(({ optionId, name, kind }): ApprovalOption => ({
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
      source,
    });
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
    if (turns.has(sessionId)) notes.set(sessionId, [...(notes.get(sessionId) ?? []), told]);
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
    const question = mode === "form" ? questionFrom(requestedSchema) : undefined;
    if (!question || !sessionId) return elicitElsewhere?.(asked) ?? { action: "cancel" };
    ensure(sessionId);
    const request: QuestionRequest = {
      kind: "question",
      id: newRequestId(sessionId, `question-${log.state().seq + 1}`),
      title: message,
      ...question,
      source: { ...question.source, ...source },
    };
    const answer = await ask(sessionId, request);
    if (answer?.kind !== "question") return { action: "cancel" };
    const content = answerValue(request, answer);
    return content === undefined
      ? { action: "decline" }
      : { action: "accept", content: content as Record<string, string | string[]> };
  };

  const send = async (sessionId: string, text: string): Promise<void> => {
    turns.add(sessionId);
    stopped.delete(sessionId);
    ensure(sessionId);
    enter(sessionId, "running");
    say(sessionId, (messages) => {
      const id = `message-${log.state().seq + 1}`;
      return [
        ...messages,
        { id, from: "user", parts: [{ type: "text", id, text, streaming: false }] },
      ];
    });
    let stopReason: string;
    try {
      ({ stopReason } = await prompt({ sessionId, prompt: [{ type: "text", text }] }));
      finish(sessionId, { stopReason });
    } catch (error) {
      finish(sessionId, {
        stopReason: "error",
        error: { message: error instanceof Error ? error.message : String(error) },
      });
      notes.delete(sessionId);
      throw error;
    } finally {
      turns.delete(sessionId);
    }
    const told = notes.get(sessionId) ?? [];
    notes.delete(sessionId);
    if (told.length > 0 && stopReason !== "cancelled" && !stopped.has(sessionId))
      await deliver(sessionId, told);
  };

  const load = async (sessionId: string, run: () => Promise<unknown>) => {
    const isKnown = (runOf(sessionId)?.messages.length ?? 0) > 0;
    if (isKnown) replaying.add(sessionId);
    try {
      await run();
    } finally {
      for (const id of replaying)
        if (id === sessionId || ancestorsOf(log.state(), id).includes(sessionId))
          replaying.delete(id);
    }
  };

  const reported = new Set(
    log.events().flatMap((event) => (event.id.startsWith("acp/") ? [event.runId] : [])),
  );
  for (const run of log.state().runs.values()) {
    if (!reported.has(run.id) || followed.has(run.id) || !isActive(run.id)) continue;
    for (const { request, closed } of run.requests)
      if (!closed)
        report(run.id, [{ type: "request.closed", requestId: request.id, how: "withdrawn" }]);
    finish(run.id, {});
  }

  return {
    prompt: send,
    load,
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
        if (!asking) throw new Error("The agent no longer waits for this answer.");
        asking.settle(closed.answer);
      },
    },
  };
};

import type { ChatMessage, MessagePart } from "../message-parts.ts";
import { contentBlockFile, filesIn } from "../message-files.ts";
import type { ToolCallStatus } from "../tool-call.ts";
import type { ChatRunAnswer } from "./chat-runs.ts";

type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;

export interface PiContent {
  readonly type: string;
  readonly text?: string;
  readonly thinking?: string;
  readonly data?: string;
  readonly mimeType?: string;
  readonly id?: string;
  readonly name?: string;
  readonly arguments?: unknown;
}

export interface PiMessage {
  readonly role: string;
  readonly content?: unknown;
  readonly stopReason?: string;
  readonly errorMessage?: string | undefined;
  readonly toolCallId?: string;
  readonly isError?: boolean;
}

export interface PiState {
  readonly messages: readonly PiMessage[];
  readonly streamingMessage?: PiMessage | undefined;
  readonly isStreaming?: boolean;
}

export interface PiApproval {
  readonly id: string;
  readonly status: "waiting" | "denied";
  readonly tool: string;
  readonly input: unknown;
  readonly message?: string;
}

export interface PiApprovals {
  current: () => ReadonlyMap<string, PiApproval>;
  beforeToolCall: (
    call: {
      readonly toolCall: { readonly id: string; readonly name: string };
      readonly args: unknown;
    },
    signal?: AbortSignal,
  ) => Promise<{ block: true; reason: string } | undefined>;
  respond: (answer: ChatRunAnswer) => void;
}

export interface PiApprovalOptions {
  ask: (call: { id: string; tool: string; input: unknown }) => boolean | string;
  onChange: () => void;
}

const aborted = "Operation aborted";

export const createPiApprovals = ({ ask, onChange }: PiApprovalOptions): PiApprovals => {
  const approvals = new Map<string, PiApproval>();
  const waiting = new Map<string, (answer: ChatRunAnswer) => void>();
  return {
    current: () => approvals,
    beforeToolCall: async ({ toolCall: { id: toolCallId, name }, args }, signal) => {
      const asked = ask({ id: toolCallId, tool: name, input: args });
      if (asked === false || signal?.aborted) return undefined;
      const { promise, resolve } = Promise.withResolvers<ChatRunAnswer>();
      const id = `${toolCallId}/${Date.now()}`;
      const stop = () => resolve({ id, approved: false });
      waiting.set(id, resolve);
      signal?.addEventListener("abort", stop, { once: true });
      approvals.set(toolCallId, {
        id,
        status: "waiting",
        tool: name,
        input: args,
        ...(typeof asked === "string" ? { message: asked } : {}),
      });
      onChange();
      const { approved, reason } = await promise;
      signal?.removeEventListener("abort", stop);
      waiting.delete(id);
      if (approved || signal?.aborted) approvals.delete(toolCallId);
      else approvals.set(toolCallId, { id, status: "denied", tool: name, input: args });
      onChange();
      return approved
        ? undefined
        : {
            block: true,
            reason: signal?.aborted
              ? aborted
              : reason || "The person did not allow this tool call.",
          };
    },
    respond: (answer) => {
      const resolve = waiting.get(answer.id);
      if (!resolve) throw new Error("The agent no longer waits for this answer.");
      resolve(answer);
    },
  };
};

const contentOf = ({ content }: PiMessage): readonly PiContent[] =>
  typeof content === "string"
    ? [{ type: "text", text: content }]
    : Array.isArray(content)
      ? content
      : [];

export const fromPiState = (
  { messages, streamingMessage, isStreaming = false }: PiState,
  approvals: ReadonlyMap<string, PiApproval> = new Map(),
): ChatMessage[] => {
  const results = new Map(
    messages.flatMap((message) =>
      message.role === "toolResult" && message.toolCallId !== undefined
        ? [[message.toolCallId, message] as const]
        : [],
    ),
  );

  const listed = new Set<string>();

  const toolCall = (call: PiContent, message: Partial<PiMessage>): ToolCallPart => {
    const { id = "", name = "", arguments: input } = call;
    listed.add(id);
    const result = results.get(id);
    const approval = approvals.get(id);
    const isCut = message.stopReason === "error" || message.stopReason === "aborted";
    const isOver = isCut || !isStreaming;
    const said = result ? contentOf(result) : [];
    const text = said.flatMap((part) => part.text ?? []).join("\n");
    const status: ToolCallStatus =
      approval?.status === "denied"
        ? "denied"
        : approval && !isOver
          ? "waiting"
          : result
            ? result.isError
              ? text === aborted
                ? "canceled"
                : "failed"
              : "done"
            : isOver
              ? message.stopReason === "aborted"
                ? "canceled"
                : "failed"
              : message === streamingMessage
                ? "preparing"
                : "running";
    const error = result ? text : isCut ? (message.errorMessage ?? "") : undefined;
    const files = filesIn(said, id, contentBlockFile);
    return {
      type: "tool-call",
      id,
      tool: name,
      status,
      input: JSON.stringify(input ?? {}),
      ...(status === "done" ? { output: text } : {}),
      ...(status === "failed" && error !== undefined ? { error } : {}),
      ...(files.length > 0 ? { files } : {}),
      ...(approval && status === "waiting"
        ? {
            approval: {
              id: approval.id,
              ...(approval.message === undefined ? {} : { message: approval.message }),
            },
          }
        : {}),
    };
  };

  const partsOf = (message: PiMessage, id: string): MessagePart[] => {
    const content = contentOf(message);
    return content.flatMap((part, index): MessagePart[] => {
      const partId = `${id}:${index}`;
      const streaming = message === streamingMessage && index === content.length - 1;
      switch (part.type) {
        case "text":
          return [{ type: "text", id: partId, text: part.text ?? "", streaming }];
        case "thinking":
          return part.thinking
            ? [{ type: "reasoning", id: partId, text: part.thinking, streaming }]
            : [];
        case "image": {
          const file = contentBlockFile(part, partId);
          return file ? [{ type: "file", ...file }] : [];
        }
        case "toolCall":
          return [toolCall(part, message)];
        default:
          return [];
      }
    });
  };

  const shown: ChatMessage[] = [];
  for (const [index, message] of [...messages, streamingMessage].entries()) {
    if (message?.role !== "user" && message?.role !== "assistant") continue;
    const id = `pi-${index}`;
    const parts = partsOf(message, id);
    const last = shown.at(-1);
    if (message.role === "assistant" && last?.from === "assistant") last.parts.push(...parts);
    else shown.push({ id, from: message.role, parts });
  }
  const caller = shown.at(-1);
  if (isStreaming && caller?.from === "assistant")
    for (const [id, { status, tool, input }] of approvals)
      if (status === "waiting" && !listed.has(id))
        caller.parts.push(toolCall({ type: "toolCall", id, name: tool, arguments: input }, {}));
  return shown;
};

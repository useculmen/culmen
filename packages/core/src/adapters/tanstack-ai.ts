import type { ChatMessage, MessagePart } from "../message-parts.ts";
import type { ToolCallState } from "../tool-call.ts";

type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;

export interface TanStackPart {
  readonly type: string;
  readonly content?: unknown;
  readonly id?: string;
  readonly name?: string;
  readonly arguments?: string;
  readonly state?: string;
  readonly approval?: {
    readonly id: string;
    readonly needsApproval?: boolean;
    readonly approved?: boolean;
  };
  readonly output?: unknown;
  readonly toolCallId?: string;
  readonly outcome?: string;
  readonly error?: string;
}

export interface TanStackMessage {
  readonly id: string;
  readonly role: string;
  readonly name?: string;
  readonly parts: readonly TanStackPart[];
}

interface ToolResult {
  readonly state?: string;
  readonly outcome?: string;
  readonly error?: string;
  readonly content?: unknown;
}

const textOf = (content: unknown): string =>
  typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content
          .flatMap((part: { type?: unknown; content?: unknown }) =>
            part?.type === "text" && typeof part.content === "string" ? [part.content] : [],
          )
          .join("")
      : content === undefined
        ? ""
        : JSON.stringify(content);

const callState = (part: TanStackPart, result: ToolResult | undefined): ToolCallState => {
  if (result?.outcome === "denied" || part.approval?.approved === false) return "denied";
  if (result?.state === "error" || part.state === "error") return "failed";
  if (result?.state === "complete" || part.state === "complete") return "succeeded";
  switch (part.state) {
    case "approval-requested":
      return "awaiting-approval";
    case "input-complete":
    case "approval-responded":
      return "running";
    default:
      return "input-streaming";
  }
};

const toolCall = (part: TanStackPart, result: ToolResult | undefined): ToolCallPart => {
  const state = callState(part, result);
  const output =
    result && result.state !== "error"
      ? textOf(result.content)
      : part.output === undefined
        ? undefined
        : textOf(part.output);
  const error = result?.error ?? (state === "failed" ? "" : undefined);
  return {
    type: "tool-call",
    id: part.id ?? "",
    tool: part.name ?? "",
    state,
    input: part.arguments ?? "",
    ...(state === "succeeded" && output !== undefined ? { output } : {}),
    ...(error === undefined ? {} : { error }),
    ...(state === "awaiting-approval" && part.approval
      ? { approval: { id: part.approval.id } }
      : {}),
  };
};

export const fromTanStackMessages = (
  messages: readonly TanStackMessage[],
  streaming = false,
): ChatMessage[] => {
  const results = new Map<string, ToolResult>(
    messages.flatMap((message) =>
      message.parts.flatMap((part) =>
        part.type === "tool-result" && part.toolCallId !== undefined
          ? [[part.toolCallId, part] as const]
          : [],
      ),
    ),
  );
  const shown = messages.filter(
    (message) => message.role === "user" || message.role === "assistant",
  );
  return shown.map((message, index) => {
    const live = streaming && index === shown.length - 1 && message.role === "assistant";
    const parts = message.parts.flatMap((part, at): MessagePart[] => {
      const id = `${message.id}:${at}`;
      switch (part.type) {
        case "text":
          return [{ type: "text", id, text: textOf(part.content), streaming: false }];
        case "thinking":
          return [{ type: "reasoning", id, text: textOf(part.content), streaming: false }];
        case "tool-call":
          return [toolCall(part, part.id === undefined ? undefined : results.get(part.id))];
        default:
          return [];
      }
    });
    const last = parts.at(-1);
    if (live && last && last.type !== "tool-call")
      parts[parts.length - 1] = { ...last, streaming: true };
    return {
      id: message.id,
      from: message.role === "user" ? "user" : "assistant",
      ...(message.name ? { author: message.name } : {}),
      parts,
    };
  });
};

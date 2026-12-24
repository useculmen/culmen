import { filesIn, mediaFile } from "../message-files.ts";
import { endPastCalls } from "../message-fold.ts";
import type { ChatMessage, MessagePart } from "../message-parts.ts";
import type { ToolCallStatus } from "../tool-call.ts";

type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;

export interface TanStackPart {
  readonly type: string;
  readonly content?: unknown;
  readonly source?: unknown;
  readonly metadata?: unknown;
  readonly id?: string;
  readonly name?: string;
  readonly reasoning?: string;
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

const callStatus = (part: TanStackPart, result: ToolResult | undefined): ToolCallStatus => {
  if (result?.outcome === "denied" || part.approval?.approved === false) return "denied";
  if (result?.state === "error" || part.state === "error") return "failed";
  if (result?.state === "complete" || part.state === "complete") return "done";
  switch (part.state) {
    case "approval-requested":
      return "waiting";
    case "input-complete":
    case "approval-responded":
      return "running";
    default:
      return "preparing";
  }
};

const toolCall = (part: TanStackPart, result: ToolResult | undefined): ToolCallPart => {
  const status = callStatus(part, result);
  const output =
    result && result.state !== "error"
      ? textOf(result.content)
      : part.output === undefined
        ? undefined
        : textOf(part.output);
  const files = filesIn(result?.content ?? part.output, part.id ?? "");
  const error = result?.error ?? (status === "failed" ? "" : undefined);
  return {
    type: "tool-call",
    id: part.id ?? "",
    tool: part.name ?? "",
    status,
    input: part.arguments ?? "",
    ...(status === "done" && output !== undefined ? { output } : {}),
    ...(status === "done" && files.length > 0 ? { files } : {}),
    ...(error === undefined ? {} : { error }),
    ...(status === "waiting" && part.approval ? { approval: { id: part.approval.id } } : {}),
  };
};

const cutOff = (call: ToolCallPart, live: boolean): ToolCallPart =>
  call.status === "preparing" && !live ? { ...call, status: "failed" } : call;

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
  const chat = shown.map((message, index): ChatMessage => {
    const live = streaming && index === shown.length - 1 && message.role === "assistant";
    const thoughts = new Set(
      message.parts.flatMap((part) => (part.type === "thinking" ? [textOf(part.content)] : [])),
    );
    const parts = message.parts.flatMap((part, at): MessagePart[] => {
      const id = `${message.id}:${at}`;
      switch (part.type) {
        case "text":
          return [{ type: "text", id, text: textOf(part.content), streaming: false }];
        case "thinking":
          return [{ type: "reasoning", id, text: textOf(part.content), streaming: false }];
        case "structured-output":
          return part.reasoning && !thoughts.has(part.reasoning)
            ? [{ type: "reasoning", id, text: part.reasoning, streaming: false }]
            : [];
        case "tool-call":
          return [cutOff(toolCall(part, results.get(part.id ?? "")), live)];
        default: {
          const file = mediaFile(part, id);
          return file ? [{ type: "file", ...file }] : [];
        }
      }
    });
    const last = parts.at(-1);
    if (live && last && "streaming" in last) parts[parts.length - 1] = { ...last, streaming: true };
    return {
      id: message.id,
      from: message.role === "user" ? "user" : "assistant",
      ...(message.name ? { author: message.name } : {}),
      parts,
    };
  });
  return [...endPastCalls(chat)];
};

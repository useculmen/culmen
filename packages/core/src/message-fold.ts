import type { ChatMessage, MessageFile, MessagePart } from "./message-parts.ts";
import { isToolCallSettled } from "./tool-call.ts";

type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;
type StreamedPart = Extract<MessagePart, { type: "text" | "reasoning" }>;

export const textOf = (content: unknown): string =>
  typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content
          .flatMap((part: { type?: unknown; text?: unknown }) =>
            part?.type === "text" && typeof part.text === "string" ? [part.text] : [],
          )
          .join("")
      : "";

const ownerOf = (messages: readonly ChatMessage[], id: string) =>
  messages.findIndex(
    (message) => message.id === id || message.parts.some((part) => part.id === id),
  );

export const lastStreaming = (messages: readonly ChatMessage[], type: StreamedPart["type"]) =>
  messages
    .flatMap((message) => message.parts)
    .findLast((part) => part.type === type && part.streaming)?.id;

const append = (
  messages: readonly ChatMessage[],
  index: number,
  part: MessagePart,
  fallback: Omit<ChatMessage, "parts">,
): ChatMessage[] => {
  const owner = messages[index];
  if (!owner) return [...messages, { ...fallback, parts: [part] }];
  return messages.with(index, { ...owner, parts: [...owner.parts, part] });
};

export const patch = <T extends MessagePart["type"]>(
  messages: readonly ChatMessage[],
  type: T,
  id: string,
  change: (part: Extract<MessagePart, { type: T }>) => Extract<MessagePart, { type: T }>,
): readonly ChatMessage[] => {
  const index = ownerOf(messages, id);
  const owner = messages[index];
  if (!owner) return messages;
  return messages.with(index, {
    ...owner,
    parts: owner.parts.map((part) =>
      part.id === id && part.type === type
        ? change(part as Extract<MessagePart, { type: T }>)
        : part,
    ),
  });
};

const author = (name: string | undefined) => (name ? { author: name } : {});

const lastAssistant = (messages: readonly ChatMessage[]) =>
  messages.at(-1)?.from === "assistant" ? messages.length - 1 : -1;

export const startText = (
  messages: readonly ChatMessage[],
  id: string,
  role: string | undefined,
  name: string | undefined,
  within = id,
): readonly ChatMessage[] => {
  const owner = ownerOf(messages, within);
  if (messages[owner]?.parts.some((existing) => existing.id === id)) return messages;
  const part: MessagePart = { type: "text", id, text: "", streaming: true };
  if (owner !== -1) return append(messages, owner, part, { id, from: "assistant" });
  if (role === "user") return [...messages, { id, from: "user", ...author(name), parts: [part] }];
  if (role !== undefined && role !== "assistant") return messages;
  const last = lastAssistant(messages);
  const adopt = last !== -1 && !messages[last]?.parts.some((existing) => existing.type === "text");
  return append(messages, adopt ? last : -1, part, { id, from: "assistant", ...author(name) });
};

export const textAfterFiles = (messages: readonly ChatMessage[], id: string, next: string) => {
  const parts = messages[ownerOf(messages, id)]?.parts ?? [];
  const file = parts.findLastIndex((part) => part.type === "file");
  const text = parts.findIndex((part) => part.id === id && part.type === "text");
  if (text === -1 || file < text) return id;
  return parts.slice(file).find((part) => part.type === "text")?.id ?? next;
};

export const addFile = (
  messages: readonly ChatMessage[],
  id: string,
  from: ChatMessage["from"],
  name: string | undefined,
  file: MessageFile,
): readonly ChatMessage[] =>
  append(messages, ownerOf(messages, id), { type: "file", ...file }, { id, from, ...author(name) });

export const startReasoning = (
  messages: readonly ChatMessage[],
  id: string,
): readonly ChatMessage[] => {
  const owner = ownerOf(messages, id);
  if (messages[owner]?.parts.some((existing) => existing.id === id)) return messages;
  return append(
    messages,
    owner === -1 ? lastAssistant(messages) : owner,
    { type: "reasoning", id, text: "", streaming: true },
    { id, from: "assistant" },
  );
};

export const startToolCall = (
  messages: readonly ChatMessage[],
  id: string,
  tool: string,
  parent: string | undefined,
): readonly ChatMessage[] => {
  if (ownerOf(messages, id) !== -1) return messages;
  const index = parent === undefined ? lastAssistant(messages) : ownerOf(messages, parent);
  return append(
    messages,
    index,
    { type: "tool-call", id, tool, status: "preparing", input: "" },
    { id: parent ?? id, from: "assistant" },
  );
};

export const grow = (
  messages: readonly ChatMessage[],
  type: StreamedPart["type"],
  id: string,
  delta: string,
) => patch(messages, type, id, (part) => ({ ...part, text: part.text + delta }));

export const finish = (messages: readonly ChatMessage[], type: StreamedPart["type"], id: string) =>
  patch(messages, type, id, (part) => ({ ...part, streaming: false }));

export const settle = (
  messages: readonly ChatMessage[],
  id: string,
  change: Partial<ToolCallPart>,
): readonly ChatMessage[] =>
  patch(messages, "tool-call", id, (part) =>
    isToolCallSettled(part.status) ? part : { ...part, ...change },
  );

export const everyPart = (
  messages: readonly ChatMessage[],
  change: (part: MessagePart) => MessagePart,
): readonly ChatMessage[] =>
  messages.map((message) => ({ ...message, parts: message.parts.map(change) }));

export const cancelCall = (part: MessagePart): MessagePart =>
  part.type !== "tool-call" || isToolCallSettled(part.status)
    ? part
    : { ...part, status: "canceled" };

export const hasNoResult = ({ status, error }: ToolCallPart) =>
  !isToolCallSettled(status) || (status === "failed" && error === undefined);

export const callsById = (messages: readonly ChatMessage[]): ReadonlyMap<string, ToolCallPart> =>
  new Map(
    messages.flatMap(({ parts }) =>
      parts.flatMap((part) => (part.type === "tool-call" ? [[part.id, part] as const] : [])),
    ),
  );

export const keepCanceled = (
  messages: readonly ChatMessage[],
  before: readonly ChatMessage[],
  isStopped = false,
): readonly ChatMessage[] => {
  const known = callsById(before);
  return everyPart(messages, (part) => {
    if (part.type !== "tool-call" || !hasNoResult(part)) return part;
    const status = known.get(part.id)?.status;
    return status === "canceled" || (isStopped && status !== "failed")
      ? { ...part, status: "canceled" }
      : part;
  });
};

export const endPastCalls = (messages: readonly ChatMessage[]): readonly ChatMessage[] => {
  const prompt = messages.findLastIndex(({ from }) => from === "user");
  return messages.map((message, index) =>
    index > prompt
      ? message
      : {
          ...message,
          parts: message.parts.map((part) =>
            part.type === "tool-call" && (part.status === "preparing" || part.status === "running")
              ? { ...part, status: "failed" }
              : part,
          ),
        },
  );
};

export const endStreaming = (part: MessagePart): MessagePart =>
  !("streaming" in part) || !part.streaming ? part : { ...part, streaming: false };

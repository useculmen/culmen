import type { ChatMessage, MessagePart } from "./message-parts.ts";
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
): readonly ChatMessage[] => {
  const owner = ownerOf(messages, id);
  if (messages[owner]?.parts.some((existing) => existing.id === id)) return messages;
  const part: MessagePart = { type: "text", id, text: "", streaming: true };
  if (owner !== -1) return append(messages, owner, part, { id, from: "assistant" });
  if (role === "user") return [...messages, { id, from: "user", ...author(name), parts: [part] }];
  if (role !== undefined && role !== "assistant") return messages;
  const last = lastAssistant(messages);
  const adopt = last !== -1 && !messages[last]?.parts.some((existing) => existing.type === "text");
  return append(messages, adopt ? last : -1, part, { id, from: "assistant", ...author(name) });
};

export const startReasoning = (
  messages: readonly ChatMessage[],
  id: string,
): readonly ChatMessage[] =>
  ownerOf(messages, id) !== -1
    ? messages
    : append(
        messages,
        lastAssistant(messages),
        { type: "reasoning", id, text: "", streaming: true },
        { id, from: "assistant" },
      );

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
    { type: "tool-call", id, tool, state: "input-streaming", input: "" },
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
    isToolCallSettled(part.state) ? part : { ...part, ...change },
  );

export const everyPart = (
  messages: readonly ChatMessage[],
  change: (part: MessagePart) => MessagePart,
): readonly ChatMessage[] =>
  messages.map((message) => ({ ...message, parts: message.parts.map(change) }));

export const endStreaming = (part: MessagePart): MessagePart =>
  part.type === "tool-call" || !part.streaming ? part : { ...part, streaming: false };

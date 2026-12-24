import {
  endPastCalls,
  textOf,
  startText,
  startReasoning,
  startToolCall,
  addFile,
  grow,
  finish,
  settle,
  patch,
  everyPart,
  endStreaming,
  lastStreaming,
} from "../message-fold.ts";
import { filesIn } from "../message-files.ts";
import type { ChatMessage } from "../message-parts.ts";
import { isToolCallSettled } from "../tool-call.ts";

export interface AgUiInterrupt {
  readonly id: string;
  readonly reason?: string;
  readonly subagentRunId?: string;
  readonly responseSchema?: Readonly<Record<string, unknown>>;
  readonly expiresAt?: string;
  readonly metadata?: Readonly<Record<string, unknown>>;
  readonly message?: string;
  readonly toolCallId?: string;
}

interface AgUiToolCall {
  readonly id: string;
  readonly type?: string;
  readonly function: { readonly name: string; readonly arguments: string };
}

export interface AgUiMessage {
  readonly id: string;
  readonly role: string;
  readonly name?: string;
  readonly content?: unknown;
  readonly toolCalls?: readonly AgUiToolCall[];
  readonly toolCallId?: string;
  readonly error?: string;
}

export interface AgUiEvent {
  readonly type: string;
  readonly messageId?: string;
  readonly role?: string;
  readonly name?: string;
  readonly delta?: unknown;
  readonly toolCallId?: string;
  readonly toolCallName?: string;
  readonly parentMessageId?: string;
  readonly content?: unknown;
  readonly messages?: readonly AgUiMessage[];
  readonly outcome?: { readonly type: string; readonly interrupts?: readonly AgUiInterrupt[] };
  readonly message?: string;
}

const resultOf = (id: string, content: unknown) => {
  const files = filesIn(content, id);
  return { output: textOf(content), ...(files.length > 0 ? { files } : {}) };
};

const fromSnapshot = (snapshot: readonly AgUiMessage[]): readonly ChatMessage[] =>
  snapshot.reduce<readonly ChatMessage[]>((messages, message) => {
    const { id, role, name } = message;
    switch (role) {
      case "user":
      case "assistant": {
        const text = textOf(message.content);
        let next = messages;
        const files = filesIn(message.content, id);
        if (text || (role === "user" && files.length === 0))
          next = finish(grow(startText(next, id, role, name), "text", id, text), "text", id);
        for (const file of files) next = addFile(next, id, role, name, file);
        for (const call of message.toolCalls ?? []) {
          next = startToolCall(next, call.id, call.function.name, id);
          next = patch(next, "tool-call", call.id, (part) => ({
            ...part,
            input: call.function.arguments,
            status: "running",
          }));
        }
        return next;
      }
      case "tool":
        return message.toolCallId === undefined
          ? messages
          : settle(
              messages,
              message.toolCallId,
              message.error === undefined
                ? { status: "done", ...resultOf(message.toolCallId, message.content) }
                : { status: "failed", error: message.error },
            );
      case "reasoning":
        return finish(
          grow(startReasoning(messages, id), "reasoning", id, textOf(message.content)),
          "reasoning",
          id,
        );
      default:
        return messages;
    }
  }, []);

export const applyAgUiEvent = (
  messages: readonly ChatMessage[],
  event: AgUiEvent,
): readonly ChatMessage[] => {
  const { messageId, toolCallId } = event;
  const delta = typeof event.delta === "string" ? event.delta : "";
  switch (event.type) {
    case "TEXT_MESSAGE_START":
      return messageId === undefined
        ? messages
        : startText(messages, messageId, event.role, event.name);
    case "TEXT_MESSAGE_CONTENT":
      return messageId === undefined ? messages : grow(messages, "text", messageId, delta);
    case "TEXT_MESSAGE_END":
      return messageId === undefined ? messages : finish(messages, "text", messageId);
    case "TEXT_MESSAGE_CHUNK": {
      const id = messageId ?? lastStreaming(messages, "text");
      if (id === undefined) return messages;
      return grow(startText(messages, id, event.role, event.name), "text", id, delta);
    }
    case "REASONING_MESSAGE_START":
      return messageId === undefined ? messages : startReasoning(messages, messageId);
    case "REASONING_MESSAGE_CONTENT":
      return messageId === undefined ? messages : grow(messages, "reasoning", messageId, delta);
    case "REASONING_MESSAGE_END":
      return messageId === undefined ? messages : finish(messages, "reasoning", messageId);
    case "REASONING_MESSAGE_CHUNK": {
      const id = messageId ?? lastStreaming(messages, "reasoning");
      if (id === undefined) return messages;
      return grow(startReasoning(messages, id), "reasoning", id, delta);
    }
    case "TOOL_CALL_START":
      return toolCallId === undefined || event.toolCallName === undefined
        ? messages
        : startToolCall(messages, toolCallId, event.toolCallName, event.parentMessageId);
    case "TOOL_CALL_CHUNK": {
      if (toolCallId === undefined) return messages;
      const started =
        event.toolCallName === undefined
          ? messages
          : startToolCall(messages, toolCallId, event.toolCallName, event.parentMessageId);
      return patch(started, "tool-call", toolCallId, (part) => ({
        ...part,
        input: part.input + delta,
      }));
    }
    case "TOOL_CALL_ARGS":
      return toolCallId === undefined
        ? messages
        : patch(messages, "tool-call", toolCallId, (part) => ({
            ...part,
            input: part.input + delta,
          }));
    case "TOOL_CALL_END":
      return toolCallId === undefined
        ? messages
        : patch(messages, "tool-call", toolCallId, (part) =>
            part.status === "preparing" ? { ...part, status: "running" } : part,
          );
    case "TOOL_CALL_RESULT":
      return toolCallId === undefined
        ? messages
        : patch(messages, "tool-call", toolCallId, (part) =>
            isToolCallSettled(part.status) && part.status !== "canceled"
              ? part
              : { ...part, status: "done", ...resultOf(toolCallId, event.content) },
          );
    case "MESSAGES_SNAPSHOT":
      return endPastCalls(fromSnapshot(event.messages ?? []));
    case "RUN_FINISHED":
      return (event.outcome?.interrupts ?? []).reduce(
        (next, { id, message, toolCallId: call }) =>
          call === undefined
            ? next
            : settle(next, call, {
                status: "waiting",
                approval: message === undefined ? { id } : { id, message },
              }),
        everyPart(messages, endStreaming),
      );
    case "RUN_ERROR":
      return everyPart(messages, (part) =>
        part.type !== "tool-call"
          ? endStreaming(part)
          : isToolCallSettled(part.status)
            ? part
            : { ...part, status: "failed", error: event.message ?? "" },
      );
    default:
      return messages;
  }
};

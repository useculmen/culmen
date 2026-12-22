import {
  textOf,
  startText,
  startReasoning,
  startToolCall,
  grow,
  finish,
  settle,
  patch,
  everyPart,
  endStreaming,
  lastStreaming,
} from "../message-fold.ts";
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

const fromSnapshot = (snapshot: readonly AgUiMessage[]): readonly ChatMessage[] =>
  snapshot.reduce<readonly ChatMessage[]>((messages, message) => {
    const { id, role, name } = message;
    switch (role) {
      case "user":
      case "assistant": {
        const text = textOf(message.content);
        let next = messages;
        if (text || role === "user")
          next = finish(grow(startText(next, id, role, name), "text", id, text), "text", id);
        for (const call of message.toolCalls ?? []) {
          next = startToolCall(next, call.id, call.function.name, id);
          next = patch(next, "tool-call", call.id, (part) => ({
            ...part,
            input: call.function.arguments,
            state: "running",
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
                ? { state: "succeeded", output: textOf(message.content) }
                : { state: "failed", error: message.error },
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
            part.state === "input-streaming" ? { ...part, state: "running" } : part,
          );
    case "TOOL_CALL_RESULT":
      return toolCallId === undefined
        ? messages
        : settle(messages, toolCallId, { state: "succeeded", output: textOf(event.content) });
    case "MESSAGES_SNAPSHOT":
      return fromSnapshot(event.messages ?? []);
    case "RUN_FINISHED":
      return (event.outcome?.interrupts ?? []).reduce(
        (next, { id, message, toolCallId: call }) =>
          call === undefined
            ? next
            : settle(next, call, {
                state: "awaiting-approval",
                approval: message === undefined ? { id } : { id, message },
              }),
        everyPart(messages, endStreaming),
      );
    case "RUN_ERROR":
      return everyPart(messages, (part) =>
        part.type !== "tool-call"
          ? endStreaming(part)
          : isToolCallSettled(part.state)
            ? part
            : { ...part, state: "failed", error: event.message ?? "" },
      );
    default:
      return messages;
  }
};

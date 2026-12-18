import { describe, expect, it } from "vitest";
import { applyAgUiEvent, type AgUiEvent } from "./ag-ui.ts";
import type { ChatMessage } from "../message-parts.ts";

const run = (events: AgUiEvent[], from: readonly ChatMessage[] = []) =>
  events.reduce(applyAgUiEvent, from);

describe("applyAgUiEvent", () => {
  it("folds a streamed run into one assistant message with reasoning, text and a tool call", () => {
    const messages = run([
      { type: "TEXT_MESSAGE_START", messageId: "u1", role: "user" },
      { type: "TEXT_MESSAGE_CONTENT", messageId: "u1", delta: "Weather?" },
      { type: "TEXT_MESSAGE_END", messageId: "u1" },
      { type: "RUN_STARTED" },
      { type: "REASONING_MESSAGE_START", messageId: "r1", role: "reasoning" },
      { type: "REASONING_MESSAGE_CONTENT", messageId: "r1", delta: "Check " },
      { type: "REASONING_MESSAGE_CONTENT", messageId: "r1", delta: "the forecast" },
      { type: "REASONING_MESSAGE_END", messageId: "r1" },
      { type: "TEXT_MESSAGE_START", messageId: "a1", role: "assistant" },
      { type: "TEXT_MESSAGE_CONTENT", messageId: "a1", delta: "Looking it up." },
      {
        type: "TOOL_CALL_START",
        toolCallId: "t1",
        toolCallName: "forecast",
        parentMessageId: "a1",
      },
      { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '{"city":' },
      { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '"Oslo"}' },
      { type: "TOOL_CALL_END", toolCallId: "t1" },
      {
        type: "TOOL_CALL_RESULT",
        messageId: "m9",
        toolCallId: "t1",
        content: [{ type: "text", text: "-3 °C" }],
      },
      { type: "TEXT_MESSAGE_END", messageId: "a1" },
      { type: "RUN_FINISHED" },
    ]);
    expect(messages).toEqual([
      {
        id: "u1",
        from: "user",
        parts: [{ type: "text", id: "u1", text: "Weather?", streaming: false }],
      },
      {
        id: "r1",
        from: "assistant",
        parts: [
          { type: "reasoning", id: "r1", text: "Check the forecast", streaming: false },
          { type: "text", id: "a1", text: "Looking it up.", streaming: false },
          {
            type: "tool-call",
            id: "t1",
            tool: "forecast",
            state: "succeeded",
            input: '{"city":"Oslo"}',
            output: "-3 °C",
          },
        ],
      },
    ]);
  });

  it("asks for approval when a run ends on an interrupt for a tool call", () => {
    const [message] = run([
      { type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "delete_branch" },
      { type: "TOOL_CALL_END", toolCallId: "t1" },
      {
        type: "RUN_FINISHED",
        outcome: {
          type: "interrupt",
          interrupts: [{ id: "i1", message: "Delete main?", toolCallId: "t1" }],
        },
      },
    ]);
    expect(message?.parts[0]).toMatchObject({
      state: "awaiting-approval",
      approval: { id: "i1", message: "Delete main?" },
    });
  });

  it("ends streaming and fails unsettled tool calls when the run errors", () => {
    const [message] = run([
      { type: "TEXT_MESSAGE_CHUNK", messageId: "a1", delta: "Half" },
      { type: "TEXT_MESSAGE_CHUNK", delta: " done" },
      { type: "TOOL_CALL_CHUNK", toolCallId: "t1", toolCallName: "search", delta: "{" },
      { type: "RUN_ERROR", message: "Rate limited" },
    ]);
    expect(message?.parts).toEqual([
      { type: "text", id: "a1", text: "Half done", streaming: false },
      {
        type: "tool-call",
        id: "t1",
        tool: "search",
        state: "failed",
        input: "{",
        error: "Rate limited",
      },
    ]);
  });

  it("rebuilds the conversation from a messages snapshot and hides system messages", () => {
    const messages = run([
      {
        type: "MESSAGES_SNAPSHOT",
        messages: [
          { id: "s1", role: "system", content: "Be brief" },
          { id: "u1", role: "user", name: "Ada", content: "List files" },
          {
            id: "a1",
            role: "assistant",
            toolCalls: [{ id: "t1", type: "function", function: { name: "ls", arguments: "{}" } }],
          },
          { id: "x1", role: "tool", toolCallId: "t1", content: "", error: "Denied by policy" },
          { id: "a2", role: "assistant", content: "I could not list them." },
        ],
      },
    ]);
    expect(messages).toEqual([
      {
        id: "u1",
        from: "user",
        author: "Ada",
        parts: [{ type: "text", id: "u1", text: "List files", streaming: false }],
      },
      {
        id: "a1",
        from: "assistant",
        parts: [
          {
            type: "tool-call",
            id: "t1",
            tool: "ls",
            state: "failed",
            input: "{}",
            error: "Denied by policy",
          },
          { type: "text", id: "a2", text: "I could not list them.", streaming: false },
        ],
      },
    ]);
  });

  it("returns the same array for events it does not render", () => {
    const messages = run([{ type: "TEXT_MESSAGE_START", messageId: "a1" }]);
    expect(
      applyAgUiEvent(messages, {
        type: "STATE_DELTA",
        delta: [{ op: "add", path: "/step", value: 2 }],
      }),
    ).toBe(messages);
  });
});

import { expect, test } from "vitest";
import { fromAiSdkMessages, type AiSdkMessage } from "./ai-sdk.ts";

const partsOf = (parts: readonly unknown[], streaming = false, ...after: AiSdkMessage[]) =>
  fromAiSdkMessages([{ id: "a1", role: "assistant", parts }, ...after], streaming)[0]!.parts;

test("maps text, reasoning, files and sources, and leaves out system messages and step marks", () => {
  expect(
    fromAiSdkMessages([
      { id: "s1", role: "system", parts: [{ type: "text", text: "Be brief" }] },
      {
        id: "u1",
        role: "user",
        parts: [
          {
            type: "file",
            mediaType: "application/pdf",
            filename: "plan.pdf",
            url: "https://example.com/plan.pdf",
          },
          { type: "text", text: "Sum this up" },
        ],
      },
      {
        id: "a1",
        role: "assistant",
        parts: [
          { type: "step-start" },
          { type: "reasoning", text: "Read it", state: "done" },
          { type: "source-url", sourceId: "s1", url: "https://example.com", title: "Example" },
          {
            type: "source-document",
            sourceId: "s2",
            mediaType: "application/pdf",
            title: "Plan",
          },
          { type: "source-url", sourceId: "s1", url: "https://example.com", title: "Example" },
          {
            type: "text",
            text: "Two steps.",
            citations: [
              { source: { id: "s2", title: "Plan" }, citedText: "First, then second" },
              { source: { id: "s3", url: "https://example.org" } },
            ],
          },
        ],
      },
    ]),
  ).toEqual([
    {
      id: "u1",
      from: "user",
      parts: [
        {
          type: "file",
          id: "u1:0",
          kind: "document",
          url: "https://example.com/plan.pdf",
          mediaType: "application/pdf",
          name: "plan.pdf",
        },
        { type: "text", id: "u1:1", text: "Sum this up", streaming: false },
      ],
    },
    {
      id: "a1",
      from: "assistant",
      parts: [
        { type: "reasoning", id: "a1:1", text: "Read it", streaming: false },
        { type: "source", id: "s1", title: "Example", url: "https://example.com" },
        { type: "source", id: "s2", title: "Plan", quote: "First, then second" },
        { type: "text", id: "a1:5", text: "Two steps.", streaming: false },
        { type: "source", id: "s3", title: "https://example.org", url: "https://example.org" },
      ],
    },
  ]);
});

test.each([
  [{ state: "input-available" }, { status: "running" }],
  [
    { state: "approval-requested", approval: { id: "p", requestReason: "Pay 2 €" } },
    { status: "waiting", approval: { id: "p", message: "Pay 2 €" } },
  ],
  [
    { state: "approval-requested", approval: { id: "p", isAutomatic: true } },
    { status: "running" },
  ],
  [{ state: "approval-responded", approval: { id: "p", approved: true } }, { status: "running" }],
  [{ state: "approval-responded", approval: { id: "p", approved: false } }, { status: "denied" }],
  [{ state: "output-denied", approval: { id: "p", approved: false } }, { status: "denied" }],
  [
    { state: "output-available", output: "Paid" },
    { status: "done", output: "Paid" },
  ],
  [
    { state: "output-error", errorText: "No funds" },
    { status: "failed", error: "No funds" },
  ],
])("maps a tool call %o", (given, expected) => {
  const call = { toolCallId: "c1", input: { amount: 2 }, ...given };
  const shown = {
    type: "tool-call",
    id: "c1",
    tool: "pay-now",
    input: '{"amount":2}',
    ...expected,
  };
  expect(partsOf([{ type: "tool-pay-now", ...call }])).toEqual([shown]);
  expect(partsOf([{ type: "dynamic-tool", toolName: "pay-now", ...call }])).toEqual([shown]);
});

test("ends what was still arriving when the response stopped", () => {
  const parts = [
    { type: "text", text: "Pay", state: "streaming" },
    { type: "tool-pay", toolCallId: "c1", state: "input-streaming", rawInput: '{"am' },
  ];
  expect(partsOf(parts, true)).toMatchObject([
    { streaming: true },
    { status: "preparing", input: '{"am' },
  ]);
  expect(partsOf(parts)).toMatchObject([{ streaming: false }, { status: "failed" }]);

  const early = {
    type: "tool-pay",
    toolCallId: "c1",
    state: "output-available",
    output: "1 of 2",
    preliminary: true,
  };
  expect(partsOf([early], true)).toMatchObject([{ status: "running", output: "1 of 2" }]);
  expect(partsOf([early])).toMatchObject([{ status: "failed" }]);

  const called = { type: "tool-pay", toolCallId: "c1", state: "input-available", input: {} };
  const next = { id: "u2", role: "user", parts: [] };
  expect(partsOf([called])).toMatchObject([{ status: "running" }]);
  expect(partsOf([called], true, next)).toMatchObject([{ status: "failed" }]);
});

test("shows a prompt sent while the agent works as a message of its own", () => {
  const messages = fromAiSdkMessages([
    {
      id: "a1",
      role: "assistant",
      parts: [
        { type: "text", text: "Reading" },
        { type: "steering-message", id: "u2", parts: [{ type: "text", text: "Skip the intro" }] },
        { type: "text", text: "Skipping it" },
      ],
    },
  ]);
  expect(messages.map(({ id, from, parts }) => [id, from, parts.map((part) => part.id)])).toEqual([
    ["a1", "assistant", ["a1:0"]],
    ["u2", "user", ["u2:0"]],
    ["a1:1", "assistant", ["a1:2"]],
  ]);
});

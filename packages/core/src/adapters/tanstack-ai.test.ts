import { describe, expect, it } from "vitest";
import { fromTanStackMessages } from "./tanstack-ai.ts";

const statusOf = (state: string, isPast: boolean, streaming = false) => {
  const call = { type: "tool-call", id: "t1", name: "rm", arguments: "{", state };
  const [message] = fromTanStackMessages(
    [
      { id: "a1", role: "assistant", parts: [call] },
      ...(isPast ? [{ id: "u2", role: "user", parts: [] }] : []),
    ],
    streaming,
  );
  const [part] = message!.parts;
  return part?.type === "tool-call" ? part.status : undefined;
};

describe("fromTanStackMessages", () => {
  it("maps parts, joins tool results to their calls and hides system messages", () => {
    expect(
      fromTanStackMessages([
        { id: "s1", role: "system", parts: [{ type: "text", content: "Be brief" }] },
        { id: "u1", role: "user", name: "Ada", parts: [{ type: "text", content: "Weather?" }] },
        {
          id: "a1",
          role: "assistant",
          parts: [
            { type: "thinking", content: "Check the forecast" },
            {
              type: "tool-call",
              id: "t1",
              name: "forecast",
              arguments: '{"city":"Oslo"}',
              state: "input-complete",
            },
            { type: "tool-result", toolCallId: "t1", state: "complete", content: "-3 °C" },
            { type: "text", content: "It is -3 °C." },
          ],
        },
      ]),
    ).toEqual([
      {
        id: "u1",
        from: "user",
        author: "Ada",
        parts: [{ type: "text", id: "u1:0", text: "Weather?", streaming: false }],
      },
      {
        id: "a1",
        from: "assistant",
        parts: [
          { type: "reasoning", id: "a1:0", text: "Check the forecast", streaming: false },
          {
            type: "tool-call",
            id: "t1",
            tool: "forecast",
            status: "done",
            input: '{"city":"Oslo"}',
            output: "-3 °C",
          },
          { type: "text", id: "a1:3", text: "It is -3 °C.", streaming: false },
        ],
      },
    ]);
  });

  it("maps approval, denial and failure, and marks the last part of a live reply as streaming", () => {
    const [message] = fromTanStackMessages(
      [
        {
          id: "a1",
          role: "assistant",
          parts: [
            {
              type: "tool-call",
              id: "t1",
              name: "rm",
              arguments: "{}",
              state: "approval-requested",
              approval: { id: "p1", needsApproval: true },
            },
            {
              type: "tool-call",
              id: "t2",
              name: "rm",
              arguments: "{}",
              state: "approval-responded",
              approval: { id: "p2", approved: false },
            },
            {
              type: "tool-call",
              id: "t3",
              name: "fetch",
              arguments: "{}",
              state: "input-complete",
            },
            {
              type: "tool-result",
              toolCallId: "t3",
              state: "error",
              error: "Timed out",
              content: "",
            },
            { type: "text", content: "Work" },
          ],
        },
      ],
      true,
    );
    expect(
      message?.parts.map((part) =>
        part.type === "tool-call"
          ? [part.status, part.approval ?? part.error]
          : part.type === "text" && part.streaming,
      ),
    ).toEqual([["waiting", { id: "p1" }], ["denied", undefined], ["failed", "Timed out"], true]);
  });

  it("shows the reasoning of a structured answer once", () => {
    const answer = { type: "structured-output", reasoning: "Weigh both" };
    const thinking = { type: "thinking", content: "Weigh both" };
    for (const parts of [[answer], [thinking, answer]])
      expect(fromTanStackMessages([{ id: "a1", role: "assistant", parts }])[0]?.parts).toEqual([
        { type: "reasoning", id: "a1:0", text: "Weigh both", streaming: false },
      ]);
  });

  it("keeps the files a person sent and a tool returned", () => {
    const image = { type: "image", source: { type: "url", value: "https://a.test/cat.png" } };
    const [sent, reply] = fromTanStackMessages([
      { id: "u1", role: "user", parts: [image, { type: "text", content: "What is this?" }] },
      {
        id: "a1",
        role: "assistant",
        parts: [
          { type: "tool-call", id: "t1", name: "draw", arguments: "{}", state: "complete" },
          { type: "tool-result", toolCallId: "t1", state: "complete", content: [image] },
        ],
      },
    ]);
    expect(sent?.parts).toEqual([
      { type: "file", id: "u1:0", kind: "image", url: "https://a.test/cat.png" },
      { type: "text", id: "u1:1", text: "What is this?", streaming: false },
    ]);
    expect(reply?.parts[0]).toMatchObject({
      status: "done",
      files: [{ id: "t1/file-0", kind: "image", url: "https://a.test/cat.png" }],
    });
  });

  it("ends a call that got no result", () => {
    expect(statusOf("input-streaming", false, true)).toBe("preparing");
    expect(statusOf("input-streaming", false)).toBe("failed");
    expect(statusOf("input-complete", false)).toBe("running");
    expect(statusOf("input-complete", true)).toBe("failed");
    expect(statusOf("approval-requested", true)).toBe("waiting");
  });
});

import { expect, test, vi } from "vitest";
import { createPiApprovals, fromPiState, type PiState } from "./pi.ts";

const call = (id: string) => ({
  type: "toolCall",
  id,
  name: "remove",
  arguments: { path: "a.txt" },
});

const asked = (id: string, state: Partial<PiState> = {}): PiState => ({
  messages: [{ role: "assistant", content: [call(id)], stopReason: "toolUse" }],
  isStreaming: true,
  ...state,
});

const statusOf = (state: PiState) => fromPiState(state)[0]!.parts[0];

test("joins the turns of a run into one response and each result to its call", () => {
  expect(
    fromPiState({
      messages: [
        { role: "system", content: "Be brief" },
        {
          role: "user",
          content: [
            { type: "text", text: "Tidy up" },
            { type: "image", data: "AA==", mimeType: "image/png" },
          ],
        },
        {
          role: "assistant",
          content: [{ type: "thinking", thinking: "Look first" }, call("c1"), call("c2")],
        },
        {
          role: "toolResult",
          toolCallId: "c1",
          content: [
            { type: "text", text: "Removed" },
            { type: "image", data: "AA==", mimeType: "image/png" },
          ],
          isError: false,
        },
        {
          role: "toolResult",
          toolCallId: "c2",
          content: [{ type: "text", text: "Not found" }],
          isError: true,
        },
        { role: "assistant", content: [{ type: "text", text: "Finished" }] },
      ],
    }),
  ).toEqual([
    {
      id: "pi-1",
      from: "user",
      parts: [
        { type: "text", id: "pi-1:0", text: "Tidy up", streaming: false },
        {
          type: "file",
          id: "pi-1:1",
          kind: "image",
          url: "data:image/png;base64,AA==",
          mediaType: "image/png",
        },
      ],
    },
    {
      id: "pi-2",
      from: "assistant",
      parts: [
        { type: "reasoning", id: "pi-2:0", text: "Look first", streaming: false },
        {
          type: "tool-call",
          id: "c1",
          tool: "remove",
          status: "done",
          input: '{"path":"a.txt"}',
          output: "Removed",
          files: [
            {
              id: "c1/file-1",
              kind: "image",
              url: "data:image/png;base64,AA==",
              mediaType: "image/png",
            },
          ],
        },
        {
          type: "tool-call",
          id: "c2",
          tool: "remove",
          status: "failed",
          input: '{"path":"a.txt"}',
          error: "Not found",
        },
        { type: "text", id: "pi-5:0", text: "Finished", streaming: false },
      ],
    },
  ]);
});

test("follows a call from the stream to its end, also when the run is cut off", () => {
  const streamingMessage = { role: "assistant", content: [call("c1")] };
  expect(statusOf({ messages: [], streamingMessage, isStreaming: true })).toMatchObject({
    status: "preparing",
  });
  expect(statusOf(asked("c1"))).toMatchObject({ status: "running" });
  expect(statusOf(asked("c1", { isStreaming: false }))).toMatchObject({ status: "failed" });
  expect(
    statusOf({
      messages: [{ ...streamingMessage, stopReason: "error", errorMessage: "Overloaded" }],
      isStreaming: true,
    }),
  ).toMatchObject({ status: "failed", error: "Overloaded" });
});

test("holds a tool until a person answers, and gives the agent the reason", async () => {
  const onChange = vi.fn();
  const approvals = createPiApprovals({
    ask: ({ id }) => id !== "free" && "Remove a.txt?",
    onChange,
  });
  const before = (id: string, signal?: AbortSignal) =>
    approvals.beforeToolCall({ toolCall: { id, name: "remove" }, args: {} }, signal);
  const respond = (id: string, answer: { approved: boolean; reason?: string }) =>
    approvals.respond({ id: approvals.current().get(id)!.id, ...answer });
  const shown = (id: string) => fromPiState(asked(id), approvals.current())[0]!.parts;

  expect(await before("free")).toBeUndefined();
  expect(onChange).not.toHaveBeenCalled();

  const allowed = before("c1");
  expect(shown("c1")).toMatchObject([
    { status: "waiting", approval: { message: "Remove a.txt?" } },
  ]);
  respond("c1", { approved: true });
  expect(await allowed).toBeUndefined();
  expect(shown("c1")).toMatchObject([{ status: "running" }]);

  const denied = before("c2");
  respond("c2", { approved: false, reason: "Keep it" });
  expect(await denied).toEqual({ block: true, reason: "Keep it" });
  expect(shown("c2")).toMatchObject([{ status: "denied" }]);
  expect(() => respond("c2", { approved: true })).toThrow("no longer waits");

  const abort = new AbortController();
  const stopped = before("c3", abort.signal);
  abort.abort();
  expect(await stopped).toMatchObject({ block: true });
  expect(approvals.current().has("c3")).toBe(false);
});

test("asks again when a model uses the id of an earlier call", () => {
  const approvals = createPiApprovals({ ask: () => true, onChange: () => undefined });
  void approvals.beforeToolCall({ toolCall: { id: "c1", name: "remove" }, args: {} });
  const result = { role: "toolResult", toolCallId: "c1", content: [], isError: false };
  const turn = { role: "assistant", content: [call("c1")] };
  const parts = fromPiState(
    { messages: [turn, result, turn], isStreaming: true },
    approvals.current(),
  )[0]!.parts;
  expect(parts.at(-1)).toMatchObject({ status: "waiting" });
});

test("shows a waiting call that another tool made", async () => {
  const approvals = createPiApprovals({ ask: () => true, onChange: () => undefined });
  void approvals.beforeToolCall({ toolCall: { id: "inner", name: "pay" }, args: { amount: 2 } });
  expect(fromPiState(asked("script"), approvals.current())[0]!.parts).toMatchObject([
    { id: "script", status: "running" },
    { id: "inner", tool: "pay", input: '{"amount":2}', status: "waiting" },
  ]);
});

const failure = (said: string) => ({
  role: "toolResult",
  toolCallId: "c1",
  content: [{ type: "text", text: said }],
  isError: true,
});

test("tells a call that the person stopped from one that failed", async () => {
  const stopped = { role: "assistant", content: [call("c1")], stopReason: "aborted" };
  expect(statusOf({ messages: [stopped] })).toMatchObject({ status: "canceled" });

  const approvals = createPiApprovals({ ask: () => true, onChange: () => undefined });
  const abort = new AbortController();
  const answer = approvals.beforeToolCall(
    { toolCall: { id: "c1", name: "remove" }, args: {} },
    abort.signal,
  );
  abort.abort();
  const text = (await answer)!.reason;
  const turn = { role: "assistant", content: [call("c1")], stopReason: "toolUse" };
  expect(statusOf({ messages: [turn, failure(text)] })).toMatchObject({ status: "canceled" });
  expect(statusOf({ messages: [turn, failure("Not found")] })).toMatchObject({
    status: "failed",
    error: "Not found",
  });
});

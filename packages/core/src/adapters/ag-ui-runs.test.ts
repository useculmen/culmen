import { afterEach, expect, test, vi } from "vitest";
import {
  requestItems,
  createRunLog,
  type Actor,
  type Answer,
  type RunLog,
} from "../engines/runs/index.ts";
import {
  createAgUiPort,
  createAgUiStream,
  type AgUiResume,
  type AgUiRunEvent,
  type AgUiStreamOptions,
} from "./ag-ui-runs.ts";
import type { AgUiInterrupt } from "./ag-ui.ts";

const ada: Actor = { kind: "person", id: "ada" };

const setup = (options: Partial<AgUiStreamOptions> = {}) => {
  const log = createRunLog({ now: () => 1 });
  const receive = createAgUiStream(log, { agentId: "a", title: "Work", ...options });
  const resumed: AgUiResume[][] = [];
  const port = createAgUiPort(log, { resume: ({ resume }) => void resumed.push(resume) });
  const answer = (runId: string, requestId: string, given: Answer) => {
    log.decide(ada, {
      runId,
      type: "request.closed",
      requestId,
      how: "answered",
      answer: given,
    });
    return port.send({ type: "answer", runId, requestId, answer: given });
  };
  return { log, receive, resumed, port, answer };
};

const start = (runId: string): AgUiRunEvent => ({ type: "RUN_STARTED", threadId: "t", runId });

const interrupt = (...interrupts: AgUiInterrupt[]): AgUiRunEvent => ({
  type: "RUN_FINISHED",
  outcome: { type: "interrupt", interrupts },
});

const say = (delta: string): AgUiRunEvent => ({
  type: "TEXT_MESSAGE_CHUNK",
  messageId: "m",
  role: "assistant",
  delta,
});

const runIn = (log: RunLog, id = "t") => log.state().runs.get(id)!;

const textIn = (log: RunLog) =>
  runIn(log)
    .messages.flatMap(({ parts }) => parts)
    .map((part) =>
      part.type === "tool-call" ? part.status : "text" in part ? part.text : part.url,
    );

const approve: Answer = { kind: "approval", decision: "approve" };

const deny: Answer = { kind: "approval", decision: "deny" };

const readState = (state: unknown) => ({
  plan: [{ label: "Read", status: (state as { status: "done" }).status }],
});

const change = (subagentRunId?: string): AgUiRunEvent => ({
  type: "STATE_DELTA",
  delta: [{ op: "replace", path: "/status", value: "done" }],
  ...(subagentRunId === undefined ? {} : { subagentRunId }),
});

afterEach(() => void vi.useRealTimers());

test("reads an unfinished run again from its start, however it is cut up", () => {
  const { log, receive } = setup();
  for (const event of [start("1"), say("a"), say("b"), say("c")]) receive(event);
  const again = createAgUiStream(log, { agentId: "a", title: "Work" });
  for (const event of [start("1"), say("abc"), say("d"), say("e")]) again(event);
  expect(textIn(log)).toEqual(["abcde"]);
});

test("asks again when a later run uses the same interrupt id", async () => {
  const { log, receive, resumed, answer } = setup();
  const ask = interrupt({ id: "i", reason: "tool_call", message: "Sure?" });
  receive(start("1"));
  receive(ask);
  await answer("t", "i", approve);
  receive(start("2"));
  receive(ask);
  const [item] = requestItems(log.state(), 1);
  await answer("t", item!.request.id, deny);
  expect(resumed).toEqual([
    [{ interruptId: "i", status: "resolved", payload: { approved: true } }],
    [{ interruptId: "i", status: "resolved", payload: { approved: false } }],
  ]);
});

test("answers every interrupt at once, even from inside a subscriber", async () => {
  const { log, receive, resumed, answer } = setup();
  log.subscribe(([event]) => {
    if (event?.type === "request") void answer(event.runId, event.request.id, approve);
  });
  receive(start("1"));
  receive(interrupt({ id: "a", reason: "tool_call" }, { id: "b", reason: "tool_call" }));
  await Promise.resolve();
  expect(resumed.map((entries) => entries.map(({ interruptId }) => interruptId))).toEqual([
    ["a", "b"],
  ]);
});

test("abandons a form it cannot show once the person refuses it", async () => {
  const { receive, resumed, answer } = setup();
  const responseSchema = {
    type: "object",
    properties: { from: { type: "string" }, to: { type: "object" } },
    required: ["to"],
  };
  receive(start("1"));
  receive(interrupt({ id: "form", reason: "input_required", responseSchema }));
  await answer("t", "form", deny);
  expect(resumed).toEqual([[{ interruptId: "form", status: "cancelled" }]]);
});

test("moves on when the last open interrupt expires", async () => {
  vi.useFakeTimers({ now: 0 });
  const { receive, resumed, answer } = setup();
  receive(start("1"));
  receive(
    interrupt(
      { id: "a", reason: "tool_call" },
      { id: "b", reason: "tool_call", expiresAt: new Date(5000).toISOString() },
    ),
  );
  await answer("t", "a", approve);
  expect(resumed).toEqual([]);
  await vi.advanceTimersByTimeAsync(5000);
  expect(resumed).toEqual([
    [
      { interruptId: "a", status: "resolved", payload: { approved: true } },
      { interruptId: "b", status: "cancelled" },
    ],
  ]);
});

test("finds the subagent that made a call when the result does not name it", () => {
  const { log, receive } = setup();
  receive(start("1"));
  receive({ type: "SUBAGENT_STARTED", subagentRunId: "s", name: "Reader" });
  const call = { toolCallId: "c", toolCallName: "read" };
  receive({ type: "TOOL_CALL_START", subagentRunId: "s", ...call });
  receive({ type: "TOOL_CALL_END", subagentRunId: "s", toolCallId: "c" });
  receive({ type: "TOOL_CALL_RESULT", toolCallId: "c", content: "2 rows" });
  expect(runIn(log, "s").messages[0]!.parts[0]).toMatchObject({
    status: "done",
    output: "2 rows",
  });
  expect(runIn(log).messages).toEqual([]);
});

test("closes the subagents of a run that fails, but not a run of its own", () => {
  const { log, receive } = setup();
  receive(start("1"));
  receive({ type: "SUBAGENT_STARTED", subagentRunId: "s", name: "Reader" });
  const other = createAgUiStream(log, { agentId: "b", title: "Other" });
  other({ type: "RUN_STARTED", threadId: "u", runId: "9", parentRunId: "1" });
  receive({ type: "RUN_ERROR", message: "Rate limited" });
  expect(runIn(log, "u").parentId).toBe("t");
  expect(["t", "s", "u"].map((id) => runIn(log, id).status)).toEqual([
    "failed",
    "canceled",
    "running",
  ]);
});

test("keeps a refusal when a snapshot forgets it", async () => {
  const { log, receive, answer } = setup();
  receive(start("1"));
  receive({ type: "TOOL_CALL_START", toolCallId: "c", toolCallName: "drop" });
  receive({ type: "TOOL_CALL_END", toolCallId: "c" });
  receive(interrupt({ id: "i", reason: "tool_call", toolCallId: "c" }));
  await answer("t", "i", deny);
  receive(start("2"));
  receive({
    type: "MESSAGES_SNAPSHOT",
    messages: [
      {
        id: "x",
        role: "assistant",
        toolCalls: [{ id: "c", function: { name: "drop", arguments: "" } }],
      },
      { id: "y", role: "tool", toolCallId: "c", content: "The user said no" },
    ],
  });
  expect(textIn(log)).toEqual(["denied"]);
});

test("keeps shared state on the thread and waits for a snapshot when a change does not fit", () => {
  const { log, receive } = setup({ readState });
  receive(start("1"));
  receive({ type: "SUBAGENT_STARTED", subagentRunId: "s", name: "Reader" });
  receive(change());
  expect(runIn(log).plans).toEqual([]);
  receive({ type: "STATE_SNAPSHOT", snapshot: { status: "pending" } });
  receive(change("s"));
  expect(runIn(log).plans.map(({ steps }) => steps[0]!.status)).toEqual(["done"]);
  expect(runIn(log, "s").plans).toEqual([]);
});

test("keeps a call canceled when a snapshot in the next run shows it without a result", () => {
  const { log, receive } = setup();
  const call = {
    id: "x",
    role: "assistant",
    toolCalls: [{ id: "c", function: { name: "drop", arguments: "{}" } }],
  };
  const prompt = { id: "u", role: "user", content: "Go on" };
  receive(start("1"));
  receive({ type: "TOOL_CALL_START", toolCallId: "c", toolCallName: "drop" });
  receive({ type: "RUN_FINISHED", outcome: { type: "cancelled" } });
  receive(start("2"));
  receive({ type: "MESSAGES_SNAPSHOT", messages: [call] });
  expect(textIn(log)).toEqual(["canceled"]);
  receive({ type: "MESSAGES_SNAPSHOT", messages: [call, prompt] });
  expect(textIn(log)).toEqual(["canceled", "Go on"]);
  receive({ type: "TOOL_CALL_RESULT", toolCallId: "c", content: "Dropped" });
  expect(textIn(log)).toEqual(["done", "Go on"]);
});

const place = { type: "string", enum: ["eu", "us"] };
const copies = { type: "integer" };

test.each<[string, Record<string, unknown>, Answer, string]>([
  ["an answered form", { place, copies }, { kind: "form", values: { copies: 2 } }, "running"],
  ["a skipped form", { place, copies }, { kind: "form" }, "denied"],
  ["an answered question", { place }, { kind: "question", values: ["eu"] }, "running"],
  ["a skipped question", { place }, { kind: "question", values: [] }, "denied"],
])("moves the tool call on after %s", async (_, properties, given, status) => {
  const { log, receive, answer } = setup();
  const responseSchema = { type: "object", properties };
  receive(start("1"));
  receive({ type: "TOOL_CALL_START", toolCallId: "c", toolCallName: "deploy" });
  receive({ type: "TOOL_CALL_END", toolCallId: "c" });
  receive(interrupt({ id: "i", reason: "input_required", toolCallId: "c", responseSchema }));
  expect(runIn(log).requests[0]!.request).toMatchObject({ kind: given.kind, toolCallId: "c" });
  expect(textIn(log)).toEqual(["waiting"]);
  await answer("t", "i", given);
  receive(start("2"));
  expect(textIn(log)).toEqual([status]);
});

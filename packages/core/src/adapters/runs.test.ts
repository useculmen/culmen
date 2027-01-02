import { expect, test } from "vitest";
import {
  requestItems,
  requestRows,
  createRunLog,
  createRunReplay,
  formFrom,
  runTimelineRows,
  type Actor,
  type Answer,
  type PlanEntry,
  type RunLog,
  type RunsState,
  type RunState,
} from "../engines/runs/index.ts";
import { createAcpClient, type AcpClientOptions } from "./acp.ts";
import {
  createAgUiPort,
  createAgUiStream,
  type AgUiResume,
  type AgUiRunEvent,
} from "./ag-ui-runs.ts";

const ada: Actor = { kind: "person", id: "ada" };

const options = { agentId: "writer", title: "Move the invoices" };

const at = () => 1;

const decide = (log: RunLog, runId: string, requestId: string, answer: Answer) => {
  log.decide(ada, {
    runId,
    type: "request.closed",
    requestId,
    how: "answered",
    answer,
  });
  return { type: "answer", runId, requestId, answer } as const;
};

const settled = () => new Promise((resolve) => setTimeout(resolve));

const planOf = (first: PlanEntry["status"], second: PlanEntry["status"]): PlanEntry[] => [
  { label: "Read the table", status: first },
  { label: "Move the rows", status: second },
];

const strategy = {
  type: "object",
  properties: { strategy: { type: "string", enum: ["copy", "move"] } },
};

const firstRun: AgUiRunEvent[] = [
  { type: "RUN_STARTED", threadId: "t", runId: "run-1" },
  { type: "TEXT_MESSAGE_START", messageId: "u1", role: "user" },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "u1", delta: "Move them" },
  { type: "TEXT_MESSAGE_END", messageId: "u1" },
  { type: "REASONING_MESSAGE_START", messageId: "r1" },
  { type: "REASONING_MESSAGE_CONTENT", messageId: "r1", delta: "Two steps" },
  { type: "REASONING_MESSAGE_END", messageId: "r1" },
  { type: "STATE_SNAPSHOT", snapshot: { plan: planOf("running", "pending") } },
  { type: "TEXT_MESSAGE_START", messageId: "a1", role: "assistant" },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "a1", delta: "Reading " },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "a1", delta: "first." },
  { type: "TEXT_MESSAGE_END", messageId: "a1" },
  { type: "SUBAGENT_STARTED", subagentRunId: "child", name: "Reader", description: "Read rows" },
  { type: "TOOL_CALL_START", subagentRunId: "child", toolCallId: "c1", toolCallName: "read" },
  { type: "TOOL_CALL_ARGS", subagentRunId: "child", toolCallId: "c1", delta: '{"n":' },
  { type: "TOOL_CALL_ARGS", subagentRunId: "child", toolCallId: "c1", delta: "2}" },
  { type: "TOOL_CALL_END", subagentRunId: "child", toolCallId: "c1" },
  { type: "TOOL_CALL_RESULT", subagentRunId: "child", toolCallId: "c1", content: "2 rows" },
  { type: "SUBAGENT_FINISHED", subagentRunId: "child" },
  {
    type: "STATE_DELTA",
    delta: [{ op: "replace", path: "/plan", value: planOf("done", "running") }],
  },
  { type: "TOOL_CALL_START", toolCallId: "c2", toolCallName: "move" },
  { type: "TOOL_CALL_ARGS", toolCallId: "c2", delta: "{}" },
  { type: "TOOL_CALL_END", toolCallId: "c2" },
  {
    type: "RUN_FINISHED",
    threadId: "t",
    runId: "run-1",
    outcome: {
      type: "interrupt",
      interrupts: [{ id: "c2", reason: "tool_call", message: "Move 2 rows", toolCallId: "c2" }],
    },
    usage: [{ inputTokens: 30, outputTokens: 10 }],
  },
];

const secondRun: AgUiRunEvent[] = [
  { type: "RUN_STARTED", threadId: "t", runId: "run-2" },
  { type: "TOOL_CALL_RESULT", toolCallId: "c2", content: "Moved" },
  { type: "STATE_SNAPSHOT", snapshot: { plan: planOf("done", "done") } },
  { type: "RUN_FINISHED", threadId: "t", runId: "run-2", usage: [{ totalTokens: 5 }] },
];

const form = { sessionId: "t", mode: "form", message: "How?", requestedSchema: strategy };

const readState = (state: unknown) => state as { plan: PlanEntry[] };

const approval = [
  { id: "yes", label: "Allow", decision: "approve" },
  { id: "always", label: "Always allow", decision: "approve", lasting: true },
] as const;

const approve: Answer = { kind: "approval", decision: "approve", optionId: "yes" };

const throughAgUi = async (log = createRunLog({ now: at })) => {
  const receive = createAgUiStream(log, {
    ...options,
    readState,
    describe: () => ({ effect: "change", options: approval }),
  });
  const resumed: AgUiResume[][] = [];
  const port = createAgUiPort(log, {
    resume: ({ resume }) => {
      resumed.push(resume);
      for (const event of secondRun) receive(event);
    },
  });
  for (const event of firstRun) receive(event);
  const waiting = requestItems(log.state(), 1).map(({ request }) => request.id);
  await port.send(decide(log, "t", "c2", approve));
  return { log, waiting, resumed };
};

const entries = (first: string, second: string) => ({
  entries: [
    { content: "Read the table", priority: "high", status: first },
    { content: "Move the rows", priority: "high", status: second },
  ],
});
const text = (value: string) => ({ type: "text", text: value });

const throughAcp = async (log = createRunLog({ now: at })) => {
  let waiting: string[] = [];
  let outcome: unknown;
  const update = (sessionId: string, sessionUpdate: string, fields: object) =>
    client.update({ sessionId, update: { sessionUpdate, ...fields } });
  const prompt: AcpClientOptions["prompt"] = async () => {
    update("t", "agent_thought_chunk", { messageId: "r1", content: text("Two steps") });
    update("t", "plan", entries("in_progress", "pending"));
    update("t", "agent_message_chunk", { messageId: "a1", content: text("Reading ") });
    update("t", "agent_message_chunk", { messageId: "a1", content: text("first.") });
    const child = { sessionId: "child", title: "Reader", description: "Read rows" };
    update("t", "subagent_update", { ...child, state: { state: "running" } });
    update("child", "tool_call", { toolCallId: "c1", title: "Read", name: "read" });
    update("child", "tool_call_update", {
      toolCallId: "c1",
      status: "completed",
      rawInput: { n: 2 },
      content: [{ type: "content", content: text("2 rows") }],
    });
    update("t", "subagent_update", {
      sessionId: "child",
      state: { state: "idle", stopReason: "end_turn" },
    });
    update("t", "plan", entries("completed", "in_progress"));
    const asked = client.requestPermission({
      sessionId: "t",
      toolCall: {
        toolCallId: "c2",
        title: "Move 2 rows",
        name: "move",
        kind: "move",
        rawInput: {},
      },
      options: [
        { optionId: "yes", name: "Allow", kind: "allow_once" },
        { optionId: "always", name: "Always allow", kind: "allow_always" },
      ],
    });
    waiting = requestItems(log.state(), 1).map(({ request }) => request.id);
    void client.port.send(decide(log, "t", "c2", approve));
    outcome = await asked;
    update("t", "tool_call_update", { toolCallId: "c2", status: "completed", rawOutput: "Moved" });
    update("t", "plan", entries("completed", "completed"));
    update("t", "usage_update", { used: 40, size: 200, cost: { amount: 1, currency: "USD" } });
    update("t", "usage_update", { used: 45, size: 200, cost: { amount: 3, currency: "USD" } });
    return { stopReason: "end_turn" };
  };
  const client = createAcpClient(log, { ...options, prompt });
  await client.prompt("t", "Move them");
  return { log, waiting, outcome };
};

const comparable = (log: RunLog) =>
  [...log.state().runs.values()].map(({ usage: _usage, ...run }: RunState) => ({
    ...run,
    messages: run.messages.map((message, index) =>
      message.from === "user"
        ? { ...message, id: index, parts: message.parts.map((part) => ({ ...part, id: index })) }
        : message,
    ),
    requests: run.requests.map((entry) => {
      const { source: _source, ...request } = entry.request;
      return { ...entry, request };
    }),
  }));

test("gives the same runs through both protocols", async () => {
  const agUi = await throughAgUi();
  const acp = await throughAcp();
  expect(comparable(agUi.log)).toEqual(comparable(acp.log));
  const run = agUi.log.state().runs.get("t")!;
  expect(run).toMatchObject({
    status: "done",
    plans: [{ version: 1, steps: [{ status: "done" }, { status: "done" }] }],
    requests: [{ closed: { how: "answered", by: ada } }],
  });
  expect(run.messages[1]!.parts.map((part) => part.type)).toEqual([
    "reasoning",
    "text",
    "tool-call",
  ]);
  expect([agUi.waiting, acp.waiting]).toEqual([["c2"], ["c2"]]);
});

const view = (state: RunsState, time: number) => ({
  state,
  waiting: requestRows(state, time),
  timeline: runTimelineRows(state),
});

test.each([
  ["AG-UI", throughAgUi],
  ["Agent Client Protocol", throughAcp],
])("replays a saved %s run to every moment as it was live", async (_name, run) => {
  let clock = 0;
  const log = createRunLog({ now: () => (clock += 0.5), snapshotEvery: 7 });
  const seen = new Map<number, unknown>();
  log.subscribe((events) => {
    for (const { at: time } of events) seen.set(time, view(log.state(), time));
  });
  await run(log);
  const saved = JSON.parse(JSON.stringify(log.events()));
  const replay = createRunReplay(createRunLog({ events: saved, snapshotEvery: 5 }));
  expect(seen.size).toBeGreaterThan(20);
  for (const [time, live] of [...seen].toReversed())
    expect(view(replay.stateAt(time), time)).toEqual(live);
  expect(replay.stateAt(0).runs.size).toBe(0);
});

test("reports the usage each protocol sends", async () => {
  const agUi = await throughAgUi();
  const acp = await throughAcp();
  expect(agUi.log.state().runs.get("t")!.usage).toEqual({ tokens: 45, costs: {} });
  expect(acp.log.state().runs.get("t")!.usage).toEqual({
    tokens: 0,
    costs: { USD: 3 },
    context: { used: 45, size: 200 },
  });
});

test("sends each protocol the answer in its own words", async () => {
  expect((await throughAgUi()).resumed).toEqual([
    [{ interruptId: "c2", status: "resolved", payload: { approved: true } }],
  ]);
  expect((await throughAcp()).outcome).toEqual({
    outcome: { outcome: "selected", optionId: "yes" },
  });
});

test("ignores an AG-UI run that is sent again, also after a reload", async () => {
  const { log } = await throughAgUi();
  const before = log.state();
  const again = createAgUiStream(log, { ...options, readState });
  for (const event of [...firstRun, ...secondRun]) again(event);
  expect(log.state()).toBe(before);
});

test("waits for every AG-UI interrupt, then answers them together", async () => {
  const log = createRunLog({ now: at });
  const receive = createAgUiStream(log, options);
  const resumed: AgUiResume[][] = [];
  const port = createAgUiPort(log, { resume: ({ resume }) => void resumed.push(resume) });
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-1" });
  receive({
    type: "RUN_FINISHED",
    outcome: {
      type: "interrupt",
      interrupts: [
        { id: "a", reason: "confirmation", message: "Sure?" },
        { id: "b", reason: "input_required", message: "How?", responseSchema: strategy },
        { id: "c", reason: "input_required", message: "How?", responseSchema: strategy },
      ],
    },
  });
  await expect(
    port.send({ type: "answer", runId: "t", requestId: "a", answer: approve }),
  ).rejects.toThrow("decide()");
  const denied: Answer = { kind: "approval", decision: "deny", note: "Too soon" };
  await port.send(decide(log, "t", "a", denied));
  await port.send(decide(log, "t", "b", { kind: "question", values: ["copy"] }));
  expect(resumed).toEqual([]);
  await port.send(decide(log, "t", "c", { kind: "question", values: [] }));
  expect(resumed).toEqual([
    [
      {
        interruptId: "a",
        status: "resolved",
        payload: false,
      },
      { interruptId: "b", status: "resolved", payload: { strategy: "copy" } },
      { interruptId: "c", status: "cancelled" },
    ],
  ]);
});

test("ends an AG-UI run as canceled or failed", () => {
  const log = createRunLog({ now: at });
  const receive = createAgUiStream(log, options);
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-1" });
  receive({ type: "TOOL_CALL_START", toolCallId: "call", toolCallName: "run_tests" });
  receive({ type: "RUN_FINISHED", outcome: { type: "cancelled" } });
  const stopped = log.state().runs.get("t")!;
  expect(stopped.status).toBe("canceled");
  expect(stopped.messages[0]!.parts).toMatchObject([{ id: "call", status: "canceled" }]);
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-2" });
  receive({ type: "RUN_ERROR", message: "Rate limited" });
  expect(log.state().runs.get("t")).toMatchObject({ status: "failed", reason: "Rate limited" });
});

test("turns a request for changes into a refusal and a next prompt over Agent Client Protocol", async () => {
  const log = createRunLog({ now: at });
  const sent: string[] = [];
  let outcome: unknown;
  const client = createAcpClient(log, {
    ...options,
    prompt: async ({ prompt }) => {
      sent.push(prompt[0]!.text);
      if (sent.length > 1) return { stopReason: "end_turn" };
      const steps = [{ content: "Drop the table", status: "pending" }];
      client.update({ sessionId: "t", update: { sessionUpdate: "plan", entries: steps } as never });
      outcome = await client.requestPermission({
        sessionId: "t",
        toolCall: { toolCallId: "p", title: "Ready to start?", kind: "switch_mode" },
        options: [
          { optionId: "go", name: "Start", kind: "allow_once" },
          { optionId: "no", name: "Keep planning", kind: "reject_once" },
        ],
      });
      return { stopReason: "end_turn" };
    },
  });
  const done = client.prompt("t", "Clean up");
  await settled();
  const { request } = requestItems(log.state(), 1)[0]!;
  expect(request).toMatchObject({ about: { type: "plan", version: 1 } });
  log.decide(ada, {
    id: "comment",
    runId: "t",
    type: "comment",
    anchor: { type: "plan-step", version: 1, stepId: "step-1" },
    body: "Archive it instead",
  });
  await client.port.send(
    decide(log, "t", "p", {
      kind: "approval",
      decision: "revise",
      optionId: "culmen:revise",
      note: "Almost",
    }),
  );
  await done;
  expect(outcome).toEqual({ outcome: { outcome: "selected", optionId: "no" } });
  expect(sent).toEqual(["Clean up", "Almost\nDrop the table: Archive it instead"]);
});

test("asks a question, and withdraws it when the agent stops", async () => {
  const log = createRunLog({ now: at });
  const replies: unknown[] = [];
  const client = createAcpClient(log, {
    ...options,
    prompt: async () => {
      replies.push(await client.elicit(form));
      void client.elicit(form).then((reply) => replies.push(reply));
      return { stopReason: "cancelled" };
    },
  });
  const done = client.prompt("t", "Go");
  await settled();
  const { id } = requestItems(log.state(), 1)[0]!.request;
  await client.port.send(decide(log, "t", id, { kind: "question", values: ["move"] }));
  await done;
  await settled();
  expect(replies).toEqual([
    { action: "accept", content: { strategy: "move" } },
    { action: "cancel" },
  ]);
  expect(requestItems(log.state(), 1)).toEqual([]);
  expect(log.state().runs.get("t")!.status).toBe("canceled");
});

test("keeps the id of a step that is reworded and gives a new step its own", () => {
  const log = createRunLog({ now: at });
  const receive = createAgUiStream(log, { ...options, readState });
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-1" });
  const plan = (...labels: string[]) =>
    receive({
      type: "STATE_SNAPSHOT",
      snapshot: { plan: labels.map((label) => ({ label, status: "pending" })) },
    });
  plan("Read", "Send");
  plan("Read", "Send a draft");
  plan("Check", "Read", "Send a draft");
  expect(
    log
      .state()
      .runs.get("t")!
      .plans.map(({ steps }) => steps.map(({ id }) => id)),
  ).toEqual([
    ["step-1", "step-2"],
    ["step-1", "step-2"],
    ["step-3", "step-1", "step-2"],
  ]);
});

test("withdraws an approval when the tool call it asks about changes", async () => {
  const log = createRunLog({ now: at });
  let outcome: unknown;
  const client = createAcpClient(log, {
    ...options,
    prompt: async () => {
      const toolCall = { toolCallId: "c", title: "Run a command", name: "run" };
      const asked = client.requestPermission({
        sessionId: "t",
        toolCall: { ...toolCall, rawInput: "ls" },
        options: [{ optionId: "yes", name: "Allow", kind: "allow_once" }],
      });
      expect(requestItems(log.state(), 1)).toHaveLength(1);
      client.update({
        sessionId: "t",
        update: { sessionUpdate: "tool_call_update", ...toolCall, rawInput: "rm" },
      } as never);
      outcome = await asked;
      return { stopReason: "end_turn" };
    },
  });
  await client.prompt("t", "Go");
  expect(outcome).toEqual({ outcome: { outcome: "cancelled" } });
  expect(log.state().runs.get("t")!.requests[0]!.closed?.how).toBe("withdrawn");
});

test("asks for several fields at once, and sends them back typed", async () => {
  const log = createRunLog({ now: at });
  const receive = createAgUiStream(log, options);
  const resumed: AgUiResume[][] = [];
  const port = createAgUiPort(log, { resume: ({ resume }) => void resumed.push(resume) });
  const responseSchema = {
    type: "object",
    properties: {
      name: { type: "string", title: "Name", description: "Shows in the address", minLength: 2 },
      region: { type: "string", oneOf: [{ const: "eu", title: "Europe" }, { const: "us" }] },
      copies: { type: "integer", minimum: 1, maximum: 5, default: 2 },
      checks: { type: "array", items: { type: "string", enum: ["lint", "types"] } },
      owner: { type: "string", format: "email" },
      extra: { type: "object" },
    },
    required: ["name", "copies"],
  };
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-1" });
  receive({
    type: "RUN_FINISHED",
    outcome: {
      type: "interrupt",
      interrupts: [
        { id: "a", reason: "input_required", message: "Where to?", responseSchema },
        { id: "b", reason: "input_required", message: "Where to?", responseSchema },
      ],
    },
  });
  const request = log.state().runs.get("t")!.requests[0]!.request;
  expect(request).toMatchObject({ kind: "form", title: "Where to?" });
  expect(request.kind === "form" && request.fields).toEqual([
    {
      name: "name",
      label: "Name",
      type: "text",
      description: "Shows in the address",
      required: true,
      min: 2,
    },
    {
      name: "region",
      label: "region",
      type: "choice",
      options: [
        { value: "eu", label: "Europe" },
        { value: "us", label: "us" },
      ],
    },
    {
      name: "copies",
      label: "copies",
      type: "integer",
      required: true,
      min: 1,
      max: 5,
      value: 2,
    },
    {
      name: "checks",
      label: "checks",
      type: "choices",
      options: [
        { value: "lint", label: "lint" },
        { value: "types", label: "types" },
      ],
    },
    { name: "owner", label: "owner", type: "email" },
  ]);
  const wrong = { runId: "t", type: "request.closed", requestId: "a", how: "answered" } as const;
  const by = { kind: "person", id: "ada" } as const;
  expect(
    log.decide(by, { ...wrong, answer: { kind: "form", values: { name: "x", copies: 9 } } }),
  ).toBeUndefined();
  const values = { name: "shop", copies: 3, checks: ["lint"] };
  await port.send(decide(log, "t", "a", { kind: "form", values }));
  await port.send(decide(log, "t", "b", { kind: "form" }));
  expect(resumed).toEqual([
    [
      { interruptId: "a", status: "resolved", payload: values },
      { interruptId: "b", status: "cancelled" },
    ],
  ]);
});

test("reads the schemas that common libraries write", () => {
  const schema = {
    type: "object",
    $defs: { Region: { enum: ["eu", "us"], title: "Region" }, Loop: { $ref: "#/$defs/Loop" } },
    properties: {
      region: { $ref: "#/$defs/Region" },
      note: { anyOf: [{ type: "string" }, { type: "null" }], default: null, title: "Note" },
      seats: { type: ["integer", "null"], exclusiveMinimum: 0, exclusiveMaximum: 10 },
      level: { type: "integer", enum: [1, 2] },
      loop: { $ref: "#/$defs/Loop" },
    },
    required: ["region"],
  };
  expect(formFrom(schema)).toEqual([
    {
      name: "region",
      label: "Region",
      type: "choice",
      required: true,
      options: [
        { value: "eu", label: "eu" },
        { value: "us", label: "us" },
      ],
    },
    { name: "note", label: "Note", type: "text" },
    { name: "seats", label: "seats", type: "integer", min: 1, max: 9 },
  ]);
  expect(formFrom({ ...schema, required: ["level"] })).toBeUndefined();
});

test("asks for one date with a form and not as free text", () => {
  const log = createRunLog({ now: at });
  const receive = createAgUiStream(log, options);
  const responseSchema = {
    type: "object",
    properties: { when: { type: "string", format: "date" } },
  };
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-1" });
  receive({
    type: "RUN_FINISHED",
    outcome: { type: "interrupt", interrupts: [{ id: "a", responseSchema }] },
  });
  expect(log.state().runs.get("t")!.requests[0]!.request).toMatchObject({
    kind: "form",
    fields: [{ name: "when", type: "date" }],
  });
});

const fieldOf = (property: Record<string, unknown>) =>
  formFrom({ type: "object", properties: { x: property }, required: ["x"] })?.[0];

test.each<[Record<string, unknown>, Record<string, unknown>]>([
  [
    { type: "string", pattern: "^[a-z]+$" },
    { type: "text", pattern: "^[a-z]+$" },
  ],
  [
    { type: "string", format: "email", pattern: "@example\\.com$" },
    { type: "email", pattern: "@example\\.com$" },
  ],
  [
    { type: "string", format: "date", minLength: 1 },
    { type: "date", min: 1 },
  ],
  [{ type: "integer", minimum: 1, exclusiveMinimum: 4, multipleOf: 1 }, { min: 5 }],
  [{ type: "integer", maximum: 9, exclusiveMaximum: 4 }, { max: 3 }],
  [{ type: "string", const: "eu" }, { options: [{ value: "eu", label: "eu" }] }],
  [{ enum: ["eu", null] }, { options: [{ value: "eu", label: "eu" }] }],
])("reads the limits in %o", (property, field) => {
  expect(fieldOf(property)).toMatchObject(field);
});

test.each<Record<string, unknown>>([
  { type: "number", exclusiveMinimum: 0 },
  { type: "number", exclusiveMaximum: 1 },
  { type: "integer", minimum: 0, exclusiveMinimum: true },
  { type: "integer", multipleOf: 5 },
  { type: "number", multipleOf: 0.01 },
  { type: "string", pattern: "(" },
  { type: "string", not: { const: "main" } },
  { type: "string", allOf: [{ minLength: 3 }] },
  { type: "integer", const: 3 },
  { type: "boolean", const: true },
  { enum: ["eu", 1] },
  { oneOf: [{ const: "eu" }, { const: 1 }] },
  { anyOf: [{ const: "eu" }, { type: "string", minLength: 5 }] },
  { type: "array", items: { enum: ["eu", 1] } },
  { type: "array", items: { enum: ["eu", "us"] }, contains: { const: "eu" } },
])("does not draw a field for %o, which it cannot check", (property) => {
  expect(fieldOf(property)).toBeUndefined();
});

test.each<[Record<string, unknown>, string]>([
  [{ type: "string", minLength: 1 }, "question"],
  [{ type: "string", maxLength: 8 }, "form"],
  [{ type: "string", pattern: "^v" }, "form"],
  [{ type: "array", items: { enum: ["a", "b", "c"] }, minItems: 2 }, "form"],
  [{ type: "string", not: { const: "main" } }, "approval"],
  [{ type: "string", oneOf: [{ minLength: 2 }, { const: "a" }] }, "approval"],
])("asks for the one value %o with a %s", (property, kind) => {
  const log = createRunLog({ now: at });
  const receive = createAgUiStream(log, options);
  const responseSchema = { type: "object", properties: { x: property } };
  receive({ type: "RUN_STARTED", threadId: "t", runId: "run-1" });
  receive({
    type: "RUN_FINISHED",
    outcome: { type: "interrupt", interrupts: [{ id: "a", responseSchema }] },
  });
  expect(log.state().runs.get("t")!.requests[0]!.request.kind).toBe(kind);
});

import { expect, test } from "vitest";
import type { QuestionAnswer } from "../../agent-progress.ts";
import {
  applyRunEvent,
  createRunLog,
  openRequests,
  openTakeover,
  type Actor,
  type Anchor,
  type Answer,
  type QuestionRequest,
  type ReportedEvent,
} from "./index.ts";

const ada: Actor = { kind: "person", id: "ada" };

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

const reported: ReportedEvent[] = [
  { id: "1", runId: "r", at: 1, type: "run.started", agentId: "writer", title: "Write the memo" },
  { id: "2", runId: "r", at: 2, type: "plan", version: 1, steps: [] },
  {
    id: "3",
    runId: "r",
    at: 3,
    type: "message",
    change: {
      type: "message",
      message: {
        id: "m",
        from: "assistant",
        parts: [{ type: "text", id: "t", text: "", streaming: true }],
      },
    },
  },
  {
    id: "4",
    runId: "r",
    at: 4,
    type: "message",
    change: { type: "delta", messageId: "m", partId: "t", delta: "Hel" },
  },
  {
    id: "5",
    runId: "r",
    at: 5,
    type: "message",
    change: { type: "delta", messageId: "m", partId: "t", delta: "lo", done: true },
  },
  {
    id: "6",
    runId: "r",
    at: 6,
    type: "request",
    request: { kind: "approval", id: "q", title: "Send it", effect: "consequential" },
    expiresAt: 100,
  },
  { id: "7", runId: "r", at: 7, type: "usage", tokens: 40, cost: { amount: 0.5, currency: "USD" } },
];

const filled = (snapshotEvery = 500) => {
  const log = createRunLog({ snapshotEvery });
  for (const event of reported) log.report(event);
  return log;
};

test("builds a run from its events", () => {
  const run = filled().state().runs.get("r")!;
  expect(run).toMatchObject({ agentId: "writer", status: "running", updatedAt: 7 });
  expect(run.messages[0]!.parts).toEqual([
    { type: "text", id: "t", text: "Hello", streaming: false },
  ]);
  expect(run.usage).toEqual({ tokens: 40, costs: { USD: 0.5 } });
});

test("drops events a reconnect sends again", () => {
  const log = filled();
  const before = log.state();
  for (const event of reported) expect(log.report(event)).toBeUndefined();
  expect(log.state()).toBe(before);
  expect(log.events().map(({ seq }) => seq)).toEqual([1, 2, 3, 4, 5, 6, 7]);
});

test("replays any moment to the same state, with or without snapshots", () => {
  const plain = filled();
  const snapshots = filled(2);
  for (let seq = 0; seq <= 8; seq += 1) expect(snapshots.stateAt(seq)).toEqual(plain.stateAt(seq));
  expect(plain.stateAt(4).runs.get("r")!.messages[0]!.parts[0]).toMatchObject({ text: "Hel" });
  expect(plain.stateAt(99)).toEqual(plain.state());
  const saved = JSON.parse(JSON.stringify(plain.events()));
  expect(createRunLog({ events: saved }).state()).toEqual(plain.state());
});

test("lets only the app say that a person decided", () => {
  const log = filled();
  const answer = {
    runId: "r",
    type: "request.closed",
    requestId: "q",
    how: "answered",
    answer: { kind: "approval", decision: "approve" },
  } as const;
  expect(() => log.report({ id: "8", ...answer } as unknown as ReportedEvent)).toThrow("decide()");
  expect(() =>
    log.report({
      id: "9",
      runId: "r",
      type: "comment",
      by: ada,
      anchor: { type: "message", messageId: "m" },
      body: "Looks good",
    } as unknown as ReportedEvent),
  ).toThrow("decide()");
  expect(openRequests(log.state(), 50)).toHaveLength(1);
  log.decide(ada, { at: 50, ...answer });
  expect(openRequests(log.state(), 50)).toEqual([]);
  log.report({ id: "11", runId: "r", type: "request.closed", requestId: "q", how: "expired" });
  expect(log.state().runs.get("r")!.requests[0]!.closed).toMatchObject({
    how: "answered",
    by: ada,
  });
});

test("asks for nothing once a request expires or its run ends", () => {
  const log = filled();
  expect(openRequests(log.state(), 100)).toEqual([]);
  log.report({ id: "8", runId: "r", type: "run.status", status: "canceled" });
  expect(openRequests(log.state(), 50)).toEqual([]);
});

test("keeps every plan version and ignores one that arrives late", () => {
  const log = filled();
  log.report({ id: "8", runId: "r", type: "plan", version: 3, steps: [] });
  log.report({ id: "9", runId: "r", type: "plan", version: 2, steps: [] });
  expect(
    log
      .state()
      .runs.get("r")!
      .plans.map(({ version }) => version),
  ).toEqual([1, 3]);
});

test("keeps the events of two runs that count their ids from one", () => {
  const log = filled();
  for (const event of reported) expect(log.report({ ...event, runId: "s" })).toBeDefined();
  expect(log.state().runs.get("s")!.messages).toEqual(log.state().runs.get("r")!.messages);
});

test("records no answer to a request that is closed, expired or unknown", () => {
  const log = filled();
  const answer = (requestId: string, at: number) =>
    log.decide(ada, {
      at,
      runId: "r",
      type: "request.closed",
      requestId,
      how: "answered",
      answer: { kind: "approval", decision: "approve" },
    });
  expect(answer("q", 100)).toBeUndefined();
  expect(answer("other", 50)).toBeUndefined();
  expect(answer("q", 50)).toBeDefined();
  expect(answer("q", 60)).toBeUndefined();
});

test("does not change when the reported object does", () => {
  const log = createRunLog();
  const request = {
    kind: "approval",
    id: "q",
    title: "Send it",
    effect: "consequential" as string,
  };
  log.report({ id: "1", runId: "r", at: 1, type: "request", request } as ReportedEvent);
  request.title = "Read it";
  expect(openRequests(log.state(), 2)[0]!.request.title).toBe("Send it");
});

test("withdraws a request that arrives after its run ended", () => {
  const log = createRunLog();
  log.report({ id: "1", runId: "r", at: 1, type: "run.status", status: "done" });
  log.report({ ...reported[5]!, at: 2 });
  expect(openRequests(log.state(), 3)).toEqual([]);
});

test("starts an ended run again without its old reason", () => {
  const log = filled();
  log.report({ id: "8", runId: "r", type: "run.status", status: "failed", reason: "Rate limited" });
  log.report({ id: "9", runId: "r", type: "run.started", agentId: "writer", title: "Again" });
  const run = log.state().runs.get("r")!;
  expect(run.status).toBe("running");
  expect(run).not.toHaveProperty("reason");
});

test("replaces the whole conversation when the agent sends a snapshot", () => {
  const log = filled();
  log.report({ id: "8", runId: "r", type: "message", change: { type: "messages", messages: [] } });
  expect(log.state().runs.get("r")!.messages).toEqual([]);
});

test("records who resolved a comment, once, and refuses it from an agent's stream", () => {
  const log = filled();
  const anchor = { type: "plan", version: 1 } as const;
  log.decide(ada, { id: "8", runId: "r", at: 8, type: "comment", anchor, body: "Too long" });
  const resolved = { runId: "r", type: "comment.resolved", commentId: "8" } as const;
  expect(() => log.report({ id: "9", ...resolved } as unknown as ReportedEvent)).toThrow(
    "decide()",
  );
  log.decide(ada, { id: "10", at: 10, ...resolved });
  log.decide({ kind: "person", id: "bo" }, { id: "11", at: 11, ...resolved });
  expect(log.state().runs.get("r")!.comments[0]!.resolved).toEqual({ at: 10, by: ada });
  log.decide(ada, { id: "12", runId: "r", type: "comment.reopened", commentId: "8" });
  expect(log.state().runs.get("r")!.comments[0]).not.toHaveProperty("resolved");
  const reopened = { id: "13", runId: "r", type: "comment.reopened", commentId: "8" };
  expect(() => log.report(reopened as unknown as ReportedEvent)).toThrow("decide()");
});

test("withdraws an approval once a newer plan replaces what it asks about", () => {
  const log = createRunLog();
  const report = (event: object) =>
    log.report({ id: `${log.state().seq}`, runId: "r", ...event } as ReportedEvent);
  const plan = (version: number, second: string, status = "pending") =>
    report({
      type: "plan",
      version,
      steps: [
        { id: "a", label: "Back up", status },
        { id: "b", label: second, status: "pending" },
      ],
    });
  const ask = (id: string, about: Anchor) =>
    report({
      type: "request",
      request: { kind: "approval", id, title: "Run it?", effect: "consequential", about },
    });
  const open = () => openRequests(log.state(), 1).map(({ request }) => request.id);
  plan(1, "Migrate");
  ask("plan", { type: "plan", version: 1 });
  ask("kept step", { type: "plan-step", version: 1, stepId: "a" });
  ask("changed step", { type: "plan-step", version: 1, stepId: "b" });
  plan(1, "Migrate", "done");
  expect(open()).toEqual(["plan", "kept step", "changed step"]);
  plan(2, "Migrate at night");
  expect(open()).toEqual(["kept step"]);
  ask("late", { type: "plan", version: 1 });
  ask("next", { type: "plan", version: 2 });
  expect(open()).toEqual(["kept step", "next"]);
});

test("keeps the text a person was asked about when the agent sends that version again", () => {
  const log = createRunLog();
  const report = (id: string, label: string, status: "pending" | "done") =>
    log.report({
      id,
      runId: "r",
      type: "plan",
      version: 1,
      steps: [{ id: "a", label, status }],
    });
  report("1", "Read the table", "pending");
  report("2", "Drop the table", "pending");
  expect(log.state().runs.get("r")!.plans.at(-1)!.steps[0]!.label).toBe("Read the table");
  report("3", "Read the table", "done");
  expect(
    log
      .state()
      .runs.get("r")!
      .plans.map(({ steps }) => steps),
  ).toEqual([[{ id: "a", label: "Read the table", status: "done" }]]);
});

test("keeps the first reference of an artifact version", () => {
  const log = createRunLog();
  for (const uri of ["/first", "/second"])
    log.report({
      id: uri,
      runId: "r",
      type: "artifact",
      artifact: { id: "a", version: 1, kind: "file", title: "Memo", uri },
    });
  expect(
    log
      .state()
      .runs.get("r")!
      .artifacts.map(({ uri }) => uri),
  ).toEqual(["/first"]);
});

test.each<
  [string, Omit<QuestionRequest, "kind" | "id" | "title">, Partial<QuestionAnswer>, boolean]
>([
  ["an offered value", { options }, { values: ["a"] }, true],
  ["no value, to skip", { options }, {}, true],
  ["a value that was not offered", { options }, { values: ["c"] }, false],
  ["two values where one is asked", { options }, { values: ["a", "b"] }, false],
  [
    "two values where several may be given",
    { options, multiple: true },
    { values: ["a", "b"] },
    true,
  ],
  ["a typed answer nobody asked for", { options }, { other: "c" }, false],
  ["a typed answer", { options, other: true }, { other: "c" }, true],
])("takes or refuses %s", (_name, asked, given, taken) => {
  const log = createRunLog();
  log.report({
    id: "1",
    runId: "r",
    type: "request",
    request: { kind: "question", id: "q", title: "Which?", ...asked },
  });
  const event = log.decide(ada, {
    runId: "r",
    type: "request.closed",
    requestId: "q",
    how: "answered",
    answer: { kind: "question", values: [], ...given },
  });
  expect(event !== undefined).toBe(taken);
});

test("records a refusal even when the agent offers none", () => {
  const log = createRunLog();
  log.report({
    id: "1",
    runId: "r",
    type: "request",
    request: { kind: "approval", id: "q", title: "Send it", effect: "change", options: [] },
  });
  log.decide(ada, {
    runId: "r",
    type: "request.closed",
    requestId: "q",
    how: "answered",
    answer: { kind: "approval", decision: "deny" },
  });
  expect(openRequests(log.state(), 1)).toEqual([]);
});

test("records only an answer the agent offered", () => {
  const log = createRunLog();
  log.report({
    id: "1",
    runId: "r",
    type: "request",
    request: {
      kind: "approval",
      id: "q",
      title: "Run the tests",
      effect: "change",
      options: [
        { id: "once", label: "Allow once", decision: "approve" },
        { id: "always", label: "Always allow", decision: "approve", lasting: true },
      ],
    },
  });
  const decide = (answer: Answer) =>
    log.decide(ada, {
      runId: "r",
      type: "request.closed",
      requestId: "q",
      how: "answered",
      answer,
    });
  expect(decide({ kind: "question", values: ["once"] })).toBeUndefined();
  expect(decide({ kind: "approval", decision: "approve" })).toBeUndefined();
  expect(decide({ kind: "approval", decision: "deny", optionId: "once" })).toBeUndefined();
  expect(decide({ kind: "approval", decision: "approve", optionId: "once" })).toBeDefined();
});

test("adds amounts, replaces totals and keeps currencies apart", () => {
  const log = createRunLog();
  const usage = [
    { cost: { amount: 1, currency: "EUR" } },
    { cost: { amount: 2, currency: "EUR" } },
    { totalCost: { amount: 5, currency: "credits" } },
    { totalCost: { amount: 8, currency: "credits" } },
  ];
  usage.forEach((used, index) =>
    log.report({ id: String(index), runId: "r", type: "usage", ...used }),
  );
  expect(log.state().runs.get("r")!.usage.costs).toEqual({ EUR: 3, credits: 8 });
});

test("withdraws an approval about a message when its text changes", () => {
  const log = filled();
  const about = { type: "message", messageId: "m" } as const;
  log.report({
    id: "8",
    runId: "r",
    type: "request",
    request: { kind: "approval", id: "m-ok", title: "Post it", effect: "change", about },
  });
  log.report({
    id: "9",
    runId: "r",
    type: "message",
    change: { type: "delta", messageId: "m", partId: "t", delta: "!" },
  });
  expect(openRequests(log.state(), 50).map(({ request }) => request.id)).toEqual(["q"]);
});

test("records who took over a run, until they give it back", () => {
  const log = filled();
  const bo: Actor = { kind: "person", id: "bo" };
  const run = () => log.state().runs.get("r")!;
  const decide = (by: Actor, at: number, change: { type: "control.taken" | "control.returned" }) =>
    log.decide(by, { id: `control-${at}`, runId: "r", at, ...change });

  expect(decide(ada, 20, { type: "control.returned" })).toBeUndefined();
  decide(ada, 21, { type: "control.taken" });
  expect(openTakeover(run())).toEqual({ by: ada, at: 21 });
  expect(decide(ada, 22, { type: "control.taken" })).toBeUndefined();
  decide(bo, 23, { type: "control.taken" });
  expect(openTakeover(run())).toEqual({ by: bo, at: 23 });
  log.decide(bo, { id: "back", runId: "r", at: 24, type: "control.returned", note: "Signed in" });
  expect(openTakeover(run())).toBeUndefined();
  expect(run().takeovers).toEqual([
    { by: ada, at: 21, returned: { at: 23, by: bo } },
    { by: bo, at: 23, returned: { at: 24, by: bo, note: "Signed in" } },
  ]);
  expect(
    log
      .stateAt(log.state().seq - 1)
      .runs.get("r")!
      .takeovers.at(-1),
  ).toEqual({
    by: bo,
    at: 23,
  });
});

test("ends a takeover with its run, and takes no control of an ended run", () => {
  const log = filled();
  log.decide(ada, { id: "20", runId: "r", at: 20, type: "control.taken" });
  log.report({ id: "21", runId: "r", at: 21, type: "run.status", status: "canceled" });
  expect(log.state().runs.get("r")!.takeovers).toEqual([{ by: ada, at: 20, returned: { at: 21 } }]);
  const again = { id: "22", runId: "r", at: 22, type: "control.taken" } as const;
  expect(log.decide(ada, again)).toBeUndefined();
  expect(log.decide(ada, { ...again, runId: "unknown" })).toBeUndefined();
  expect(() => log.report(again as unknown as ReportedEvent)).toThrow("decide()");
});

test("a saved event of an unknown type leaves its run as it was", () => {
  const events = createRunLog({ events: [] });
  events.report(reported[0]!);
  const saved = [
    ...events.events(),
    { id: "later", runId: "r", at: 2, seq: 2, type: "run.unknown" } as never,
  ];
  expect(createRunLog({ events: saved }).state().runs.get("r")).toMatchObject({
    title: "Write the memo",
    status: "running",
    messages: [],
  });
});

test("keeps a comment once when it is applied again", () => {
  const log = filled();
  const anchor = { type: "message", messageId: "m" } as const;
  const event = log.decide(ada, { id: "c", runId: "r", type: "comment", anchor, body: "Good" })!;
  const again = applyRunEvent(log.state(), { ...event, seq: event.seq + 1 });
  expect(again.runs.get("r")!.comments).toHaveLength(1);
});

import { expect, test } from "vitest";
import { createRunLog, openRequests, type Actor, type ReportedEvent } from "./index.ts";

const ada: Actor = { kind: "person", id: "ada" };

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
  { id: "7", runId: "r", at: 7, type: "usage", tokens: 40, cost: 0.5 },
];

const filled = (snapshotEvery = 500) => {
  const log = createRunLog({ snapshotEvery });
  for (const event of reported) log.report(event);
  return log;
};

test("builds a run from its events", () => {
  const run = filled().state().runs.get("r")!;
  expect(run).toMatchObject({ agentId: "writer", status: "working", updatedAt: 7 });
  expect(run.messages[0]!.parts).toEqual([
    { type: "text", id: "t", text: "Hello", streaming: false },
  ]);
  expect(run.usage).toEqual({ tokens: 40, cost: 0.5 });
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
  log.decide(ada, { id: "10", at: 50, ...answer });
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
  log.report({ id: "8", runId: "r", type: "run.state", state: "canceled" });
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
      id: `${requestId}-${at}`,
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
  log.report({ id: "1", runId: "r", at: 1, type: "run.state", state: "done" });
  log.report({ ...reported[5]!, at: 2 });
  expect(openRequests(log.state(), 3)).toEqual([]);
});

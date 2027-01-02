import { expect, test } from "vitest";
import type { ToolCallStatus } from "../../tool-call.ts";
import {
  artifactRows,
  requestFromRowId,
  requestRowId,
  requestRows,
  createRunLog,
  createRunReplay,
  planReviewRow,
  runRows,
  runTimelineRows,
  toolCallDuration,
  usageRow,
  type MessageChange,
  type ReportedEvent,
  type RunStatus,
} from "./index.ts";

type Change<E = ReportedEvent> = E extends ReportedEvent ? Omit<E, "id" | "runId"> : never;

const setup = () => {
  const log = createRunLog({ now: () => 1 });
  let id = 0;
  const report = (runId: string, event: Change) =>
    log.report({ id: String((id += 1)), runId, ...event } as ReportedEvent);
  const start = (runId: string, title: string, parentId?: string) =>
    report(runId, {
      type: "run.started",
      agentId: `${runId}-agent`,
      title,
      ...(parentId === undefined ? {} : { parentId }),
    });
  return { log, report, start };
};

const note = ({ expiresAt }: { expiresAt?: number }) =>
  expiresAt === undefined ? undefined : `Expires at ${expiresAt}`;

test("shows each open request with its agent, its note and how many runs it holds up", () => {
  const { log, report, start } = setup();
  start("lead", "Release 2.4");
  start("db", "Migrate", "lead");
  report("lead", { type: "run.status", status: "waiting" });
  report("db", {
    type: "request",
    at: 2,
    expiresAt: 100,
    request: {
      kind: "approval",
      id: "r1",
      title: "Run it",
      description: "users",
      effect: "change",
    },
  });
  report("db", {
    type: "request",
    at: 3,
    request: { kind: "question", id: "r2", title: "Which day?", options: [] },
  });
  expect(requestRows(log.state(), 4, note)).toEqual([
    {
      id: requestRowId("db", "r1"),
      title: "Run it",
      kind: "approval",
      agent: "db-agent",
      description: "users",
      note: "Expires at 100",
      blocks: 1,
    },
    {
      id: requestRowId("db", "r2"),
      title: "Which day?",
      kind: "question",
      agent: "db-agent",
      blocks: 1,
    },
  ]);
});

test("gives two requests different row ids whatever their ids hold", () => {
  expect(requestRowId("a:b", "c")).not.toBe(requestRowId("a", "b:c"));
  expect(requestFromRowId(requestRowId("a:b", '"c'))).toEqual({ runId: "a:b", requestId: '"c' });
  expect(requestRowId('a","b', "c")).not.toBe(requestRowId("a", 'b","c'));
});

test("nests runs with their state and what waits in each branch", () => {
  const { log, report, start } = setup();
  start("lead", "Release 2.4");
  start("db", "Migrate", "lead");
  report("db", {
    type: "request",
    at: 2,
    request: { kind: "question", id: "q", title: "Which day?", options: [] },
  });
  report("lead", { type: "run.status", status: "canceled" });
  report("early", { type: "usage", tokens: 1 });
  expect(runRows(log.state(), 3)).toEqual([
    {
      id: "lead",
      title: "Release 2.4",
      status: "canceled",
      agent: "lead-agent",
      waiting: 1,
      children: [{ id: "db", title: "Migrate", status: "running", agent: "db-agent", waiting: 1 }],
    },
    { id: "early", title: "early", status: "idle", waiting: 0 },
  ]);
});

test("measures a run and those below it in tokens, money or an agent's own unit", () => {
  const { log, report, start } = setup();
  start("lead", "Release 2.4");
  start("db", "Migrate", "lead");
  const use = (runId: string, currency: string, amount: number) =>
    report(runId, { type: "usage", tokens: 10, cost: { amount, currency } });
  use("lead", "EUR", 1);
  use("db", "EUR", 0.5);
  use("db", "credits", 7);
  const row = (currency?: string) =>
    usageRow(log.state(), "lead", { limit: 50, ...(currency === undefined ? {} : { currency }) });
  expect(row()).toEqual({ used: 30, limit: 50 });
  expect(row("EUR")).toEqual({
    used: 1.5,
    limit: 50,
    format: { style: "currency", currency: "EUR" },
  });
  expect(row("credits")).toEqual({ used: 7, limit: 50 });
  expect(row("USD").used).toBe(0);
});

const maya = { kind: "person", id: "u1", name: "Maya" } as const;

const planned = () => {
  const { log, report, start } = setup();
  start("db", "Migrate");
  const plan = (version: number, ...steps: [id: string, label: string][]) =>
    report("db", {
      type: "plan",
      version,
      steps: steps.map(([id, label]) => ({ id, label, status: "pending" as const })),
    });
  const ask = (id: string, version: number, expiresAt?: number) =>
    report("db", {
      type: "request",
      ...(expiresAt === undefined ? {} : { expiresAt }),
      request: {
        kind: "approval",
        id,
        title: "Run this plan?",
        effect: "consequential",
        about: { type: "plan", version },
        options: [{ id: "yes", label: "Run it", decision: "approve" }],
      },
    });
  return {
    log,
    report,
    plan,
    ask,
    row: (now = 2) => planReviewRow(log.state(), "db", now, String),
  };
};

test("gives no plan review until a plan waits for approval", () => {
  const { plan, row, report } = planned();
  expect(row()).toBeUndefined();
  plan(1, ["a", "Back up"]);
  report("db", {
    type: "request",
    request: { kind: "approval", id: "other", title: "Run ls", effect: "read" },
  });
  expect(row()).toBeUndefined();
});

test("gives a plan review its versions, comments and options", () => {
  const { log, plan, ask, row } = planned();
  plan(1, ["a", "Back up"], ["b", "Migrate"]);
  const comment = (id: string, stepId: string) =>
    log.decide(maya, {
      id,
      runId: "db",
      type: "comment",
      anchor: { type: "plan-step", version: 1, stepId },
      body: "Why?",
    });
  comment("c1", "a");
  comment("c2", "b");
  log.decide(
    { kind: "agent", id: "checker" },
    { id: "c3", runId: "db", type: "comment", anchor: { type: "plan", version: 2 }, body: "Fine" },
  );
  log.decide(maya, { id: "r", runId: "db", type: "comment.resolved", commentId: "c1" });
  plan(2, ["a", "Back up"], ["b", "Migrate at night"]);
  ask("r1", 2);
  expect(row()).toEqual({
    requestId: "r1",
    title: "Run this plan?",
    status: "open",
    options: [{ id: "yes", label: "Run it", decision: "approve" }],
    versions: [
      {
        version: 1,
        steps: [
          { id: "a", label: "Back up" },
          { id: "b", label: "Migrate" },
        ],
      },
      {
        version: 2,
        steps: [
          { id: "a", label: "Back up" },
          { id: "b", label: "Migrate at night" },
        ],
      },
    ],
    comments: [
      { id: "c1", author: "Maya", body: "Why?", time: "1", stepId: "a", resolved: true },
      {
        id: "c2",
        author: "Maya",
        body: "Why?",
        time: "1",
        stepId: "b",
        quote: "Migrate",
        outdated: true,
      },
      { id: "c3", author: "checker", body: "Fine", time: "1", agent: true },
    ],
  });
});

test("says how a plan review ended, and follows the latest request", () => {
  const { log, plan, ask, row } = planned();
  plan(1, ["a", "Back up"]);
  ask("r1", 1, 50);
  expect(row(50)!.status).toBe("expired");
  plan(2, ["a", "Back up twice"]);
  expect(row()!.status).toBe("withdrawn");
  ask("r2", 2);
  expect(row()).toMatchObject({ requestId: "r2", status: "open" });
  log.decide(maya, {
    runId: "db",
    type: "request.closed",
    requestId: "r2",
    how: "answered",
    answer: { kind: "approval", decision: "deny" },
  });
  expect(row()).toMatchObject({ status: "answered", decision: "deny" });
});

const failed = ({ id }: { id: string }) =>
  id === "plan" ? { status: "failed" as const, note: "10:42" } : undefined;

test("gathers the versions of each artifact of one run under its newest title and kind", () => {
  const { log, report, start } = setup();
  start("lead", "Release 2.4");
  start("db", "Migrate", "lead");
  const make = (runId: string, id: string, version: number, title: string, kind = "document") =>
    report(runId, { type: "artifact", artifact: { id, version, kind, title, uri: "file:x" } });
  make("lead", "notes", 2, "Release notes", "page");
  make("lead", "plan", 1, "Plan");
  make("lead", "notes", 1, "Draft");
  make("db", "sql", 1, "Migration");
  expect(artifactRows(log.state(), "lead", failed)).toEqual([
    {
      id: "notes",
      title: "Release notes",
      kind: "page",
      versions: [{ version: 2 }, { version: 1 }],
    },
    {
      id: "plan",
      title: "Plan",
      kind: "document",
      versions: [{ version: 1, status: "failed", note: "10:42" }],
    },
  ]);
  expect(artifactRows(log.state(), "db")).toMatchObject([{ id: "sql" }]);
  expect(artifactRows(log.state(), "unknown")).toEqual([]);
});

test("shows when each run and tool call worked, waited and failed", () => {
  const { log, report } = setup();
  const start = (runId: string, at: number, parentId?: string) =>
    report(runId, {
      type: "run.started",
      at,
      agentId: `${runId}-agent`,
      title: runId,
      ...(parentId === undefined ? {} : { parentId }),
    });
  const state = (runId: string, at: number, next: RunStatus) =>
    report(runId, { type: "run.status", at, status: next });
  const call = (at: number, next: ToolCallStatus) =>
    report("lead", {
      type: "message",
      at,
      change: {
        type: "message",
        message: {
          id: "m",
          from: "assistant",
          parts: [{ type: "tool-call", id: "c", tool: "deploy", status: next, input: "{}" }],
        },
      },
    });
  start("lead", 0);
  start("helper", 10, "lead");
  state("helper", 20, "failed");
  start("helper", 25, "lead");
  call(30, "preparing");
  call(32, "waiting");
  state("lead", 32, "waiting");
  state("helper", 35, "failed");
  call(40, "running");
  state("lead", 40, "running");
  call(45, "done");
  expect(runTimelineRows(log.state())).toEqual([
    {
      id: "lead",
      title: "lead",
      kind: "run",
      agent: "lead-agent",
      status: "running",
      start: 0,
      spans: [
        { status: "running", start: 0, end: 32 },
        { status: "waiting", start: 32, end: 40 },
        { status: "running", start: 40 },
      ],
      children: [
        {
          id: "helper",
          title: "helper",
          kind: "run",
          agent: "helper-agent",
          status: "failed",
          start: 10,
          spans: [
            { status: "running", start: 10, end: 20 },
            { status: "failed", start: 20, end: 25 },
            { status: "running", start: 25, end: 35 },
            { status: "failed", start: 35, end: 35 },
          ],
        },
        {
          id: JSON.stringify(["lead", "c"]),
          title: "deploy",
          kind: "tool-call",
          status: "done",
          start: 30,
          spans: [
            { status: "running", start: 30, end: 32 },
            { status: "waiting", start: 32, end: 40 },
            { status: "running", start: 40, end: 45 },
          ],
        },
      ],
    },
  ]);
});

test("times every run on the clock of the whole log", () => {
  const { log, report } = setup();
  report("lead", { type: "run.status", at: 100, status: "running" });
  report("helper", { type: "run.status", at: 50, status: "running" });
  report("lead", { type: "run.status", at: 120, status: "waiting" });
  report("helper", { type: "run.status", at: 60, status: "done" });
  const rows = runTimelineRows(log.state());
  const helper = rows.find(({ id }) => id === "helper")!;
  expect(helper).toMatchObject({ start: 100, spans: [{ start: 100, end: 120 }] });
  const { start, end } = createRunReplay(log).range()!;
  expect([start, end]).toEqual([100, 120]);
});

const calling = (at: number, messageId: string, status: ToolCallStatus): Change => ({
  type: "message",
  at,
  change: {
    type: "messages",
    messages: [
      {
        id: messageId,
        from: "assistant",
        parts: [{ type: "tool-call", id: "c", tool: "read", status, input: "" }],
      },
    ],
  },
});

test("keeps the times of a finished tool call when its messages are sent again", () => {
  const { log, report } = setup();
  report("r", { type: "run.status", at: 0, status: "running" });
  report("r", calling(10, "first", "running"));
  report("r", calling(60, "first", "done"));
  const before = runTimelineRows(log.state());
  report("r", { type: "message", at: 500, change: { type: "messages", messages: [] } });
  expect(runTimelineRows(log.state())[0]!.children).toBeUndefined();
  report("r", calling(500, "second", "running"));
  report("r", calling(510, "second", "done"));
  expect(runTimelineRows(log.state())).toEqual(before);
});

test("ends an open tool call with its run, until the call goes on", () => {
  const { log, report } = setup();
  report("r", { type: "run.status", at: 0, status: "running" });
  report("r", calling(10, "m", "waiting"));
  report("r", { type: "run.status", at: 60, status: "canceled" });
  const call = () => runTimelineRows(log.state())[0]!.children![0]!;
  expect(call()).toMatchObject({
    status: "canceled",
    spans: [{ status: "waiting", start: 10, end: 60 }],
  });
  report("r", { type: "run.status", at: 80, status: "running" });
  report("r", calling(90, "m", "running"));
  expect(call()).toMatchObject({
    status: "running",
    spans: [
      { status: "waiting", start: 10, end: 90 },
      { status: "running", start: 90 },
    ],
  });
});

test("leaves a finished tool call as it was when its run ends", () => {
  const { log, report } = setup();
  report("r", { type: "run.status", at: 0, status: "running" });
  report("r", calling(10, "m", "running"));
  report("r", calling(20, "m", "done"));
  report("r", { type: "run.status", at: 30, status: "canceled" });
  expect(runTimelineRows(log.state())[0]!.children![0]).toMatchObject({
    status: "done",
    spans: [{ status: "running", start: 10, end: 20 }],
  });
});

test("ends a tool call that is first reported after its run ended", () => {
  const { log, report } = setup();
  report("r", { type: "run.status", at: 0, status: "running" });
  report("r", { type: "run.status", at: 30, status: "done" });
  report("r", calling(40, "m", "running"));
  expect(runTimelineRows(log.state())[0]!.children![0]).toMatchObject({
    status: "canceled",
    spans: [{ status: "running", start: 40, end: 40 }],
  });
});

test("keeps only the last of several statuses at one time", () => {
  const { log, report } = setup();
  report("r", { type: "run.status", at: 10, status: "running" });
  report("r", { type: "run.status", at: 20, status: "waiting" });
  report("r", { type: "run.status", at: 20, status: "running" });
  report("r", { type: "run.status", at: 30, status: "paused" });
  report("r", { type: "run.status", at: 30, status: "waiting" });
  expect(runTimelineRows(log.state())[0]!.spans).toEqual([
    { status: "running", start: 10, end: 30 },
    { status: "waiting", start: 30 },
  ]);
});

test("keeps the times of tool calls while text streams in or a part has no message", () => {
  const { log, report } = setup();
  report("r", calling(10, "m", "running"));
  const { toolCalls } = log.state().runs.get("r")!;
  const input: MessageChange = { type: "delta", messageId: "m", partId: "c", delta: "{}" };
  report("r", { type: "message", at: 20, change: input });
  report("r", {
    type: "message",
    at: 30,
    change: {
      type: "part",
      messageId: "none",
      part: { type: "tool-call", id: "lost", tool: "read", status: "running", input: "" },
    },
  });
  expect(log.state().runs.get("r")!.toolCalls).toBe(toolCalls);
});

const timing = (id: string, ...statuses: [RunStatus, number][]) => ({
  id,
  statuses: statuses.map(([status, at]) => ({ status, at })),
});

test("adds up the time in which tool calls ran, without the waits and without counting twice", () => {
  const toolCalls = [
    timing("a", ["running", 0], ["done", 4000]),
    timing("b", ["running", 2000], ["done", 6000]),
    timing("c", ["running", 7000], ["waiting", 8000], ["running", 60_000], ["failed", 61_000]),
    timing("going", ["running", 1000]),
    timing("seen-late", ["done", 9000]),
  ];
  const seconds = (...ids: string[]) =>
    toolCallDuration(
      { toolCalls },
      ids.map((id) => ({ id })),
    );
  expect(seconds("a", "b", "c")).toBe(8);
  expect(seconds("a", "going")).toBeUndefined();
  expect(seconds("a", "seen-late")).toBeUndefined();
  expect(seconds("a", "unknown")).toBeUndefined();
  expect(seconds()).toBeUndefined();
});

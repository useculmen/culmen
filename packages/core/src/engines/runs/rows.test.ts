import { expect, test } from "vitest";
import {
  attentionRowId,
  attentionRows,
  createRunLog,
  runRows,
  usageRow,
  type ReportedEvent,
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
  report("lead", { type: "run.state", state: "waiting" });
  report("db", {
    type: "request",
    at: 2,
    expiresAt: 100,
    request: { kind: "approval", id: "r1", title: "Run it", detail: "users", effect: "change" },
  });
  report("db", {
    type: "request",
    at: 3,
    request: { kind: "question", id: "r2", title: "Which day?", options: [] },
  });
  expect(attentionRows(log.state(), 4, note)).toEqual([
    {
      id: attentionRowId("db", "r1"),
      title: "Run it",
      kind: "approval",
      agent: "db-agent",
      detail: "users",
      note: "Expires at 100",
      blocks: 1,
    },
    {
      id: attentionRowId("db", "r2"),
      title: "Which day?",
      kind: "question",
      agent: "db-agent",
      blocks: 1,
    },
  ]);
});

test("gives two requests different row ids whatever their ids hold", () => {
  expect(attentionRowId("a:b", "c")).not.toBe(attentionRowId("a", "b:c"));
  expect(attentionRowId('a","b', "c")).not.toBe(attentionRowId("a", 'b","c'));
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
  report("lead", { type: "run.state", state: "canceled" });
  report("early", { type: "usage", tokens: 1 });
  expect(runRows(log.state(), 3)).toEqual([
    {
      id: "lead",
      title: "Release 2.4",
      state: "canceled",
      agent: "lead-agent",
      waiting: 1,
      children: [{ id: "db", title: "Migrate", state: "working", agent: "db-agent", waiting: 1 }],
    },
    { id: "early", title: "early", state: "idle", waiting: 0 },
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

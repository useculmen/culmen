import { expect, test } from "vitest";
import {
  attentionRowId,
  attentionRows,
  createRunLog,
  runRows,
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

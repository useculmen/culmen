import { expect, test } from "vitest";
import {
  anchorStatus,
  requestItems,
  commentsOn,
  createRunLog,
  runTree,
  usageOf,
  type Actor,
  type ReportedEvent,
  type RunNode,
  type RunPlanStep,
  type RunStatus,
} from "./index.ts";

const ada: Actor = { kind: "person", id: "ada" };

const setup = () => {
  const log = createRunLog({ now: () => 1 });
  let id = 0;
  const report = (runId: string, event: Omit<ReportedEvent, "id" | "runId">) =>
    log.report({ id: String((id += 1)), runId, ...event } as ReportedEvent);
  const start = (runId: string, parentId?: string, status: RunStatus = "running") => {
    report(runId, {
      type: "run.started",
      agentId: runId,
      title: runId,
      ...(parentId === undefined ? {} : { parentId }),
    } as ReportedEvent);
    report(runId, { type: "run.status", status } as ReportedEvent);
  };
  const ask = (runId: string, requestId: string, at: number, expiresAt?: number) =>
    report(runId, {
      type: "request",
      at,
      request: { kind: "approval", id: requestId, title: requestId, effect: "change" },
      ...(expiresAt === undefined ? {} : { expiresAt }),
    } as ReportedEvent);
  const plan = (version: number, steps: readonly RunPlanStep[]) =>
    report("r", { type: "plan", version, steps } as ReportedEvent);
  return { log, report, start, ask, plan };
};

const step = (id: string, label: string): RunPlanStep => ({ id, label, status: "pending" });

const on = (stepId: string) => ({ type: "plan-step", version: 1, stepId }) as const;

const names = (nodes: readonly RunNode[]): unknown[] =>
  nodes.map(({ run, children, openRequests }) => [run.id, openRequests, names(children)]);

test("nests runs under the run that started them and counts what waits below", () => {
  const { log, start, ask } = setup();
  start("lead");
  start("tests", "lead");
  start("docs", "lead");
  start("orphan", "gone");
  ask("tests", "a", 2);
  expect(names(runTree(log.state(), 3))).toEqual([
    [
      "lead",
      1,
      [
        ["tests", 1, []],
        ["docs", 0, []],
      ],
    ],
    ["orphan", 0, []],
  ]);
});

test("shows every run when two name each other as parent", () => {
  const { log, start } = setup();
  start("a", "b");
  start("b", "a");
  expect(
    runTree(log.state(), 1)
      .map(({ run }) => run.id)
      .toSorted(),
  ).toEqual(["a", "b"]);
});

test("puts first the request that blocks the most runs, then the one that expires first", () => {
  const { log, start, ask } = setup();
  start("alone", undefined, "waiting");
  start("lead", undefined, "waiting");
  start("tests", "lead", "waiting");
  start("docs", "lead", "waiting");
  start("busy", "lead");
  ask("alone", "oldest", 2);
  ask("alone", "expires", 3, 90);
  ask("alone", "expired", 3, 40);
  ask("lead", "plan", 4);
  expect(requestItems(log.state(), 50).map(({ request, blocks }) => [request.id, blocks])).toEqual([
    ["plan", ["tests", "docs"]],
    ["expires", []],
    ["oldest", []],
  ]);
});

test("counts a waiting run above as blocked, but not one with a request of its own", () => {
  const { log, start, ask } = setup();
  start("lead", undefined, "waiting");
  start("tests", "lead", "waiting");
  start("unit", "tests", "waiting");
  ask("tests", "mine", 2);
  ask("unit", "deep", 3);
  expect(requestItems(log.state(), 4).map(({ request, blocks }) => [request.id, blocks])).toEqual([
    ["mine", ["lead"]],
    ["deep", ["lead"]],
  ]);
});

test("adds up what a run and the runs below it used", () => {
  const { log, report, start } = setup();
  start("lead");
  start("tests", "lead");
  start("other");
  const used = (runId: string, usage: object) =>
    report(runId, { type: "usage", ...usage } as ReportedEvent);
  used("lead", { tokens: 100, cost: { amount: 1, currency: "EUR" } });
  used("lead", { context: { used: 40, size: 200 } });
  used("tests", {
    tokens: 20,
    cost: { amount: 0.5, currency: "EUR" },
    context: { used: 9, size: 10 },
  });
  used("other", { tokens: 7 });
  expect(usageOf(log.state(), "lead")).toEqual({
    tokens: 120,
    costs: { EUR: 1.5 },
    context: { used: 40, size: 200 },
  });
});

test("keeps a comment with its step when the plan changes, and says when the step did too", () => {
  const { log, plan } = setup();
  plan(1, [step("a", "Read"), step("b", "Write"), step("c", "Send")]);
  for (const stepId of ["a", "b", "c"])
    log.decide(ada, {
      id: `comment-${stepId}`,
      runId: "r",
      type: "comment",
      anchor: on(stepId),
      body: stepId,
    });
  plan(2, [step("a", "Read"), step("b", "Write a draft")]);
  const run = log.state().runs.get("r")!;
  expect(["a", "b", "c"].map((id) => anchorStatus(run, on(id)))).toEqual([
    "current",
    "outdated",
    "missing",
  ]);
  expect(anchorStatus(run, { type: "plan", version: 1 })).toBe("outdated");
  expect(
    commentsOn(run, { type: "plan-step", version: 2, stepId: "b" }).map(({ body }) => body),
  ).toEqual(["b"]);
});

const cell = (version: string, row = "INV-1") =>
  ({
    type: "reference",
    reference: {
      surface: "invoices",
      kind: "cells",
      rows: [row],
      columns: ["due"],
      label: `Due date of ${row}`,
      version,
    },
  }) as const;

test("keeps a comment on part of a screen, and asks the screen if it is still there", () => {
  const { log, plan } = setup();
  plan(1, [step("a", "Read")]);
  log.decide(ada, { id: "c", runId: "r", type: "comment", anchor: cell("1"), body: "Too soon" });
  const run = log.state().runs.get("r")!;
  expect(commentsOn(run, cell("2")).map(({ body }) => body)).toEqual(["Too soon"]);
  expect(commentsOn(run, cell("1", "INV-2"))).toEqual([]);
  expect(anchorStatus(run, cell("1"))).toBe("missing");
  expect(
    anchorStatus(run, cell("1"), ({ version }) => (version === "1" ? "outdated" : "current")),
  ).toBe("outdated");
});

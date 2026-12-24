import type { ActivityEntry, PlanAnswer, PlanStepStatus } from "@culmen/core";
import {
  createRunLog,
  type Actor,
  type ReportedEvent,
  type RunEvent,
} from "@culmen/core/engines/runs";

export const you: Actor = { kind: "person", id: "you", name: "You" };
const maya: Actor = { kind: "person", id: "maya", name: "Maya" };
const checker: Actor = { kind: "agent", id: "checker", name: "Review agent" };

export const runId = "orders";

interface NewComment {
  body: string;
  version: number;
  stepId?: string;
}

type Unsent<T> = T extends unknown ? Omit<T, "id" | "runId"> : never;

type Step = readonly [id: string, label: string];

const drafts: readonly (readonly Step[])[] = [
  [
    ["backup", "Back up the orders table"],
    ["column", "Add the region column"],
    ["fill", "Fill it for 2 million rows"],
    ["index", "Build the index"],
  ],
  [
    ["backup", "Back up the orders table"],
    ["column", "Add the region column"],
    ["fill", "Fill it for 2 million rows, in batches of 5,000"],
    ["index", "Build the index"],
    ["check", "Compare the row counts"],
  ],
  [
    ["backup", "Back up the orders table"],
    ["column", "Add the region column"],
    ["fill", "Fill it at night for 2 million rows, in batches of 5,000"],
    ["alert", "Alert the team when a batch fails"],
    ["index", "Build the index"],
    ["check", "Compare the row counts"],
  ],
];

export const clock = (at: number) => `10:${String(at).padStart(2, "0")}`;

const decisions = {
  approve: "approved the plan",
  revise: "asked for changes",
  deny: "rejected the plan",
};

export const entryOf = (event: RunEvent): ActivityEntry[] => {
  const time = clock(event.at);
  if (event.type === "run.started") return [{ title: "Read the orders schema", time }];
  if (event.type === "request") return [{ title: "Asked for approval", time }];
  if (event.type === "comment") return [{ title: `${event.by.name} commented`, time }];
  if (
    event.type === "request.closed" &&
    event.how === "answered" &&
    event.answer.kind === "approval"
  )
    return [{ title: `${event.by.name} ${decisions[event.answer.decision]}`, time }];
  return [];
};

export const createOrders = (isApproved: boolean) => {
  let minute = 20;
  const log = createRunLog({ now: () => minute });
  let count = 0;
  const next = () => {
    minute += 1;
    count += 1;
    return { id: String(count), runId };
  };
  const report = (event: Unsent<ReportedEvent>) =>
    log.report({ ...event, ...next() } as ReportedEvent);

  const plan = (version: number, statusOf: (index: number) => PlanStepStatus = () => "pending") =>
    report({
      type: "plan",
      version,
      steps: drafts[version - 1]!.map(([id, label], index) => ({
        id,
        label,
        status: statusOf(index),
      })),
    });

  const propose = (version: number) => {
    plan(version);
    report({
      type: "request",
      request: {
        kind: "approval",
        id: `plan-${version}`,
        title: "Add a region to every order",
        effect: "consequential",
        about: { type: "plan", version },
      },
    });
    report({ type: "run.status", status: "waiting" });
  };

  const comment = (by: Actor, { body, version, stepId }: NewComment) =>
    log.decide(by, {
      ...next(),
      type: "comment",
      body,
      anchor:
        stepId === undefined ? { type: "plan", version } : { type: "plan-step", version, stepId },
    });

  const settle = (type: "comment.resolved" | "comment.reopened") => (commentId: string) =>
    log.decide(you, { ...next(), type, commentId });

  const answer = ({ version, decision, note }: PlanAnswer) => {
    log.decide(you, {
      ...next(),
      type: "request.closed",
      requestId: `plan-${version}`,
      how: "answered",
      answer: { kind: "approval", decision, ...(note !== undefined && { note }) },
    });
    if (decision === "deny") return report({ type: "run.status", status: "canceled" });
    report({ type: "run.status", status: "running" });
    if (decision === "approve")
      return plan(version, (index) => (index === 0 ? "running" : "pending"));
    if (version < drafts.length) propose(version + 1);
  };

  report({ type: "run.started", agentId: "Data agent", title: "Add a region to every order" });
  report({ type: "usage", cost: { amount: 1.84, currency: "USD" } });
  propose(1);
  log.decide(maya, {
    ...next(),
    type: "comment",
    anchor: { type: "plan-step", version: 1, stepId: "fill" },
    body: "Can this run at night? Orders come in all day.",
  });
  answer({ version: 1, decision: "revise", note: "Work in batches, and check the result." });
  comment(checker, { version: 2, body: "Nothing tells the team when a batch fails." });
  if (isApproved) answer({ version: 2, decision: "approve" });
  return { log, comment, settle, answer };
};

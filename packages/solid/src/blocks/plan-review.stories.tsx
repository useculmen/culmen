import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/heading.css";
import "@culmen/css/plan-review.css";
import "@culmen/css/plan.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/usage-budget.css";
import type { ActivityEntry, PlanAnswer, PlanStepStatus } from "@culmen/core";
import {
  createRunLog,
  planReviewRow,
  usageRow,
  type Actor,
  type ReportedEvent,
  type RunEvent,
} from "@culmen/core/engines/runs";
import { createMemo, createSignal, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Heading } from "../heading/heading.tsx";
import { PlanReview, type NewPlanComment } from "../plan-review/plan-review.tsx";
import { Plan } from "../plan/plan.tsx";
import { Stack } from "../stack/stack.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { Text } from "../text/text.tsx";
import { UsageBudget } from "../usage-budget/usage-budget.tsx";

const you: Actor = { kind: "person", id: "you", name: "You" };
const maya: Actor = { kind: "person", id: "maya", name: "Maya" };
const checker: Actor = { kind: "agent", id: "checker", name: "Review agent" };

const runId = "orders";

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

const clock = (at: number) => `10:${String(at).padStart(2, "0")}`;

const decisions = {
  approve: "approved the plan",
  revise: "asked for changes",
  deny: "rejected the plan",
};

const entryOf = (event: RunEvent): ActivityEntry[] => {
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

const createOrders = (isApproved: boolean) => {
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
    report({ type: "run.state", state: "waiting" });
  };

  const comment = (by: Actor, { body, version, stepId }: NewPlanComment) =>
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
    if (decision === "deny") return report({ type: "run.state", state: "canceled" });
    report({ type: "run.state", state: "working" });
    if (decision === "approve")
      return plan(version, (index) => (index === 0 ? "active" : "pending"));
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

function PlanReviewBlock(props: { approved?: boolean; inlineSize?: string }) {
  const { log, comment, settle, answer } = createOrders(untrack(() => props.approved ?? false));
  const [state, setState] = createSignal(log.state());
  const [seen, setSeen] = createSignal(1);
  onCleanup(log.subscribe(() => setState(log.state())));
  const run = () => state().runs.get(runId)!;
  const review = createMemo(() => planReviewRow(state(), runId, 0, clock)!);
  const budget = createMemo(() => usageRow(state(), runId, { limit: 5, currency: "USD" }));
  const activity = createMemo(() => {
    state();
    return log.events().flatMap(entryOf);
  });
  const isRunning = () => run().status === "working" && review().decision === "approve";
  return (
    <main
      style={{
        "box-sizing": "border-box",
        "inline-size": props.inlineSize ?? "72rem",
        "min-block-size": "44rem",
        padding: "1.25rem 1.5rem",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <Stack gap="4">
        <Stack direction="row" align="center" justify="between" gap="3" wrap>
          <Stack gap="1">
            <Heading level={1} size="lg">
              {run().title}
            </Heading>
            <Text size="sm" tone="muted">
              {run().agentId} · shop database
            </Text>
          </Stack>
          <AgentStatus state={run().status} />
        </Stack>
        <div style={{ display: "flex", "flex-wrap": "wrap", gap: "1.5rem" }}>
          <div style={{ flex: "3 1 18rem", "min-inline-size": 0 }}>
            <Show
              when={isRunning()}
              fallback={
                <PlanReview
                  title={review().title}
                  versions={review().versions}
                  comments={review().comments}
                  state={review().state}
                  {...(review().decision && { decision: review().decision! })}
                  seen={seen()}
                  onAnswer={(given) => {
                    answer(given);
                    setSeen(given.version);
                  }}
                  onAdd={(added) => comment(you, added)}
                  onResolve={settle("comment.resolved")}
                  onReopen={settle("comment.reopened")}
                />
              }
            >
              <Plan title="The plan you approved" steps={run().plans.at(-1)!.steps} />
            </Show>
          </div>
          <aside aria-label="About this run" style={{ flex: "1 1 16rem", "min-inline-size": 0 }}>
            <Stack gap="5">
              <UsageBudget label="Cost" {...budget()} />
              <Stack gap="2">
                <Heading level={2} size="sm">
                  Activity
                </Heading>
                <ActivityLog aria-label="Run activity" entries={activity()} />
              </Stack>
            </Stack>
          </aside>
        </div>
      </Stack>
    </main>
  );
}

const meta = {
  title: "Blocks/Plan review",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1280, height: 900 },
    layout: "fullscreen",
    docs: { story: { height: "56rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const PlanWaiting: Story = {
  parameters: { screenshot: { width: 1280, height: 1400 } },
  render: () => <PlanReviewBlock />,
};

export const PlanRunning: Story = { render: () => <PlanReviewBlock approved /> };

export const PlanOnPhone: Story = {
  parameters: { screenshot: { width: 392, height: 1800 } },
  render: () => <PlanReviewBlock inlineSize="22.5rem" />,
};

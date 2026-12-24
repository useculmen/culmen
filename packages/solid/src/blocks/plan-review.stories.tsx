import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/heading.css";
import "@culmen/css/plan-review.css";
import "@culmen/css/plan.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/usage-budget.css";
import { clock, createOrders, entryOf, runId, you } from "@culmen/conformance/samples/plan-review";
import { planReviewRow, usageRow } from "@culmen/core/engines/runs";
import { createMemo, createSignal, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Heading } from "../heading/heading.tsx";
import { PlanReview } from "../plan-review/plan-review.tsx";
import { Plan } from "../plan/plan.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { UsageBudget } from "../usage-budget/usage-budget.tsx";

function PlanReviewBlock(props: { approved?: boolean }) {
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
  const isRunning = () => run().status === "running" && review().decision === "approve";
  return (
    <main
      style={{
        "box-sizing": "border-box",
        "min-block-size": "100dvh",
        padding: "1.25rem 1.5rem",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <Stack gap="4" style={{ "max-inline-size": "77rem", "margin-inline": "auto" }}>
        <Stack direction="row" align="center" justify="between" gap="3" wrap>
          <Stack gap="1">
            <Heading level={1} size="lg">
              {run().title}
            </Heading>
            <Text size="sm" tone="muted">
              {run().agentId} · shop database
            </Text>
          </Stack>
          <AgentStatus status={run().status} />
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
                  status={review().status}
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
  parameters: {
    screenshot: { width: 1280, height: 900 },
    layout: "fullscreen",
    docs: { story: { height: "56rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const PlanWaiting: Story = {
  parameters: { screenshot: { width: 1280, height: 1400 }, phoneHeight: 1800 },
  render: () => <PlanReviewBlock />,
};

export const PlanRunning: Story = { render: () => <PlanReviewBlock approved /> };

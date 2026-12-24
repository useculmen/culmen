import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/heading.css";
import "@culmen/css/plan-review.css";
import "@culmen/css/plan.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/usage-budget.css";
import { clock, createOrders, entryOf, runId, you } from "@culmen/conformance/samples/plan-review";
import { keepEqual } from "@culmen/core";
import { planReviewRow, usageRow, type RunState, type RunsState } from "@culmen/core/engines/runs";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Heading } from "../heading/heading.tsx";
import { PlanReview } from "../plan-review/plan-review.tsx";
import { Plan } from "../plan/plan.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { UsageBudget } from "../usage-budget/usage-budget.tsx";
import { useScreen } from "./screen-store.ts";

const createOrdersView = (isApproved: boolean) => {
  const { log, comment, settle, answer } = createOrders(isApproved);
  const keep = <T,>(read: (state: RunsState, run: RunState) => T) => {
    let from: RunsState | undefined;
    let shown: T;
    return () => {
      const state = log.state();
      if (state !== from) shown = keepEqual(shown, read(state, state.runs.get(runId)!));
      from = state;
      return shown;
    };
  };
  const review = keep((state) => planReviewRow(state, runId, 0, clock)!);
  return {
    subscribe: log.subscribe,
    review,
    about: keep((_, { title, agentId, status }) => ({ title, agentId, status })),
    steps: keep((_, { plans }) => plans.at(-1)!.steps),
    budget: keep((state) => usageRow(state, runId, { limit: 5, currency: "USD" })),
    activity: keep(() => log.events().flatMap(entryOf)),
    isRunning: () =>
      log.state().runs.get(runId)!.status === "running" && review().decision === "approve",
    answer,
    add: (added: Parameters<typeof comment>[1]) => void comment(you, added),
    resolve: settle("comment.resolved"),
    reopen: settle("comment.reopened"),
  };
};

interface ViewProps {
  view: ReturnType<typeof createOrdersView>;
}

function RunHeading({ view }: ViewProps) {
  const { title, agentId, status } = useScreen(view, view.about);
  return (
    <Stack direction="row" align="center" justify="between" gap="3" wrap>
      <Stack gap="1">
        <Heading level={1} size="lg">
          {title}
        </Heading>
        <Text size="sm" tone="muted">
          {agentId} · shop database
        </Text>
      </Stack>
      <AgentStatus status={status} />
    </Stack>
  );
}

function ApprovedPlan({ view }: ViewProps) {
  return <Plan title="The plan you approved" steps={useScreen(view, view.steps)} />;
}

function Review({ view }: ViewProps) {
  const { title, versions, comments, status, decision } = useScreen(view, view.review);
  const [seen, setSeen] = useState(1);
  return (
    <PlanReview
      title={title}
      versions={versions}
      comments={comments}
      status={status}
      decision={decision}
      seen={seen}
      onAnswer={(given) => {
        view.answer(given);
        setSeen(given.version);
      }}
      onAdd={view.add}
      onResolve={view.resolve}
      onReopen={view.reopen}
    />
  );
}

function CurrentPlan({ view }: ViewProps) {
  return useScreen(view, view.isRunning) ? <ApprovedPlan view={view} /> : <Review view={view} />;
}

function Cost({ view }: ViewProps) {
  return <UsageBudget label="Cost" {...useScreen(view, view.budget)} />;
}

function Activity({ view }: ViewProps) {
  return <ActivityLog aria-label="Run activity" entries={useScreen(view, view.activity)} />;
}

function PlanReviewBlock({ approved = false }: { approved?: boolean }) {
  const [view] = useState(() => createOrdersView(approved));
  return (
    <main
      style={{
        boxSizing: "border-box",
        minBlockSize: "100dvh",
        padding: "1.25rem 1.5rem",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <Stack gap="4" style={{ maxInlineSize: "77rem", marginInline: "auto" }}>
        <RunHeading view={view} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem" }}>
          <div style={{ flex: "3 1 18rem", minInlineSize: 0 }}>
            <CurrentPlan view={view} />
          </div>
          <aside aria-label="About this run" style={{ flex: "1 1 16rem", minInlineSize: 0 }}>
            <Stack gap="5">
              <Cost view={view} />
              <Stack gap="2">
                <Heading level={2} size="sm">
                  Activity
                </Heading>
                <Activity view={view} />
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

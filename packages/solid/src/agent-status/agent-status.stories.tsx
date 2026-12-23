import "@culmen/css/agent-status.css";
import spec from "@culmen/core/specs/agent-status";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "./agent-status.tsx";

const meta = {
  title: "Components/Agents/AgentStatus",
  component: AgentStatus,
  parameters: { spec },
  args: { status: "running" },
} satisfies Meta<typeof AgentStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const EveryState: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "start" }}>
      <For each={spec.props.status.type}>{(status) => <AgentStatus status={status} />}</For>
    </div>
  ),
};

export const OwnLabel: Story = {
  args: { status: "running", label: "Running the test suite" },
};

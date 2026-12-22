import "@culmen/css/agent-status.css";
import spec from "@culmen/core/specs/agent-status";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "./agent-status.tsx";
import { withIcons } from "../story-support/icons.tsx";

const meta = {
  title: "Agentic/AgentStatus",
  decorators: [withIcons],
  component: AgentStatus,
  parameters: { spec },
  args: { state: "working" },
} satisfies Meta<typeof AgentStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const EveryState: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "start" }}>
      <For each={spec.props.state.type}>{(state) => <AgentStatus state={state} />}</For>
    </div>
  ),
};

export const OwnLabel: Story = {
  args: { state: "working", label: "Running the test suite" },
};

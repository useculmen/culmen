import "@culmen/css/tool-call.css";
import { toolCallStates } from "@culmen/core";
import spec from "@culmen/core/specs/tool-call";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ToolCall } from "./tool-call.tsx";

const meta = {
  title: "Components/Agents/ToolCall",
  component: ToolCall,
  parameters: { spec },
  args: { tool: "search_docs", children: "query: streaming markdown" },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <ToolCall {...args} />
    </div>
  ),
} satisfies Meta<typeof ToolCall>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RunningTool: Story = {};

export const ToolStates: Story = {
  render: (args) => (
    <div style={{ "inline-size": "22rem", display: "grid", gap: "0.5rem" }}>
      <For each={toolCallStates}>{(state) => <ToolCall {...args} state={state} />}</For>
    </div>
  ),
};

export const ToolOutput: Story = {
  args: { state: "succeeded", open: true },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <ToolCall {...args}>
        <div>query: streaming markdown</div>
        <div>3 results from the docs</div>
      </ToolCall>
    </div>
  ),
};

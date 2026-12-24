import "@culmen/css/tool-call.css";
import { toolCallStatuses } from "@culmen/core";
import spec from "@culmen/core/specs/tool-call";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ToolCall } from "./tool-call.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Agents/ToolCall",
  component: ToolCall,
  parameters: { spec },
  args: { tool: "search_docs", children: "query: streaming markdown" },
  render: (args) => (
    <div style={{ inlineSize: chatWidth }}>
      <ToolCall {...args} />
    </div>
  ),
} satisfies Meta<typeof ToolCall>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RunningTool: Story = {};

export const ToolStates: Story = {
  render: (args) => (
    <div style={{ inlineSize: chatWidth, display: "grid", gap: "0.5rem" }}>
      {toolCallStatuses.map((status) => (
        <ToolCall key={status} {...args} status={status} />
      ))}
    </div>
  ),
};

export const ToolOutput: Story = {
  args: { status: "done", open: true },
  render: (args) => (
    <div style={{ inlineSize: chatWidth }}>
      <ToolCall {...args}>
        <div>query: streaming markdown</div>
        <div>3 results from the docs</div>
      </ToolCall>
    </div>
  ),
};

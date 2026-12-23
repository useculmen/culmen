import "@culmen/css/mcp-app-frame.css";
import { mcpAppFixture } from "@culmen/conformance/mcp-app-fixtures";
import spec from "@culmen/core/specs/mcp-app-frame";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { McpAppFrame } from "./mcp-app-frame.tsx";

const meta = {
  title: "Components/Agents/McpAppFrame",
  component: McpAppFrame,
  parameters: { spec },
  args: {
    ...mcpAppFixture,
    onToolCall: () => ({
      content: [],
      structuredContent: { summary: "Lisbon tomorrow: light rain, 19 °C." },
    }),
  },
} satisfies Meta<typeof McpAppFrame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Forecast: Story = {};

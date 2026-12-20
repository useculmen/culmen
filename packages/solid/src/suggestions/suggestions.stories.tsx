import "@culmen/css/button.css";
import "@culmen/css/suggestions.css";
import spec from "@culmen/core/specs/suggestions";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Suggestions } from "./suggestions.tsx";

const meta = {
  title: "AI/Suggestions",
  component: Suggestions,
  parameters: { spec },
  args: {
    "aria-label": "Suggested prompts",
    items: ["Explain the error", "Show me a fix", "Write a test for it", "Why did this break?"],
    onSelect: fn(),
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Suggestions {...args} />
    </div>
  ),
} satisfies Meta<typeof Suggestions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Wrapping: Story = {};

export const ScrollingRow: Story = { args: { layout: "scroll" } };

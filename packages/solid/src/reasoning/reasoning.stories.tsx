import "@culmen/css/reasoning.css";
import spec from "@culmen/core/specs/reasoning";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Reasoning } from "./reasoning.tsx";

const meta = {
  title: "AI/Reasoning",
  component: Reasoning,
  parameters: { spec },
  args: {
    seconds: 8,
    children:
      "The person wants tabs that follow the arrow keys. Manual activation keeps focus moves cheap, so I will suggest it for panels that load data.",
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Reasoning {...args} />
    </div>
  ),
} satisfies Meta<typeof Reasoning>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ReasoningCollapsed: Story = {};

export const ReasoningOpen: Story = { args: { open: true } };

export const ReasoningStreaming: Story = { args: { streaming: true, open: true } };

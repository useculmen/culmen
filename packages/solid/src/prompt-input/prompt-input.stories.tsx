import "@culmen/css/prompt-input.css";
import spec from "@culmen/core/specs/prompt-input";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { PromptInput } from "./prompt-input.tsx";

const meta = {
  title: "AI/PromptInput",
  component: PromptInput,
  parameters: { spec },
  args: { "aria-label": "Prompt", placeholder: "Ask anything" },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <PromptInput {...args} />
    </div>
  ),
} satisfies Meta<typeof PromptInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EmptyPrompt: Story = {};

export const DraftPrompt: Story = {
  args: { defaultValue: "Show me tabs that follow the arrow keys,\nwith a vertical layout." },
};

export const StopReply: Story = { args: { streaming: true } };

export const AttachAndPickModel: Story = {
  args: {
    attachable: true,
    models: [
      { value: "fast", label: "Fast" },
      { value: "deep", label: "Deep" },
    ],
    model: "fast",
    commands: [{ value: "summarize", label: "Summarize", description: "Summarize the thread" }],
  },
};

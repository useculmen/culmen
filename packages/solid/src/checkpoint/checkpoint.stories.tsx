import "@culmen/css/checkpoint.css";
import spec from "@culmen/core/specs/checkpoint";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Checkpoint } from "./checkpoint.tsx";

const meta = {
  title: "Components/Agents/Checkpoint",
  component: Checkpoint,
  parameters: { spec },
  args: { label: "Before the refactor", time: "2 minutes ago", onRestore: fn() },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <Checkpoint {...args} />
    </div>
  ),
} satisfies Meta<typeof Checkpoint>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WhileTheAgentWorks: Story = {
  args: { label: "Tests passing", time: "10:42", disabled: true },
};

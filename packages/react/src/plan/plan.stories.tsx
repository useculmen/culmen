import "@culmen/css/plan.css";
import spec from "@culmen/core/specs/plan";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plan } from "./plan.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Agents/Plan",
  component: Plan,
  parameters: { spec },
  args: {
    title: "Fix the flaky upload test",
    steps: [
      { label: "Reproduce the failure", status: "done" },
      { label: "Find the race in the retry loop", status: "done" },
      { label: "Write the fix", status: "running" },
      { label: "Run the full suite", status: "pending" },
    ],
  },
  render: (args) => (
    <div style={{ inlineSize: chatWidth }}>
      <Plan {...args} />
    </div>
  ),
} satisfies Meta<typeof Plan>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InProgress: Story = {};

export const EveryStatus: Story = {
  args: {
    title: "Release checklist",
    steps: [
      { label: "Update the changelog", status: "done" },
      { label: "Run the release build", status: "running" },
      { label: "Approve the release notes", status: "waiting" },
      { label: "Publish the docs", status: "pending" },
      { label: "Sign the macOS build", status: "failed" },
      { label: "Post to the forum", status: "skipped" },
      { label: "Build the old installer", status: "canceled" },
    ],
  },
};

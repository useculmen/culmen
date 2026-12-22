import "@culmen/css/plan.css";
import spec from "@culmen/core/specs/plan";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Plan } from "./plan.tsx";
import { withIcons } from "../story-support/icons.tsx";

const meta = {
  title: "Agentic/Plan",
  decorators: [withIcons],
  component: Plan,
  parameters: { spec },
  args: {
    title: "Fix the flaky upload test",
    steps: [
      { label: "Reproduce the failure", status: "done" },
      { label: "Find the race in the retry loop", status: "done" },
      { label: "Write the fix", status: "active" },
      { label: "Run the full suite", status: "pending" },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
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
      { label: "Run the release build", status: "active" },
      { label: "Publish the docs", status: "pending" },
      { label: "Sign the macOS build", status: "failed" },
      { label: "Post to the forum", status: "skipped" },
    ],
  },
};

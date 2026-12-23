import "@culmen/css/change-review.css";
import type { StagedChange } from "@culmen/core/engines/operate";
import spec from "@culmen/core/specs/change-review";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ChangeReview } from "./change-review.tsx";

const change = (
  id: string,
  label: string,
  before: unknown,
  after: unknown,
  rest: Partial<StagedChange> = {},
): StagedChange => ({
  id,
  target: label,
  key: "value",
  label,
  before,
  after,
  by: { kind: "agent", id: "planner", name: "Planner" },
  at: 0,
  status: "open",
  applied: true,
  covered: false,
  saving: false,
  ...rest,
});

const meta = {
  title: "Components/Agents/ChangeReview",
  component: ChangeReview,
  parameters: { spec },
  args: {
    changes: [
      change("1", "Project name", "Apollo", "Atlas"),
      change("2", "Seats", 20, 60, { problem: { status: "conflict", current: 40 } }),
      change("3", "Regions", ["Europe"], ["Europe", "Asia"]),
      change("4", "Two-step sign-in", false, true, { status: "kept" }),
      change("5", "Default role", "Viewer", "Admin", { status: "undone", applied: false }),
      change("6", "Notes", "", "Moved to the new plan", { covered: true }),
    ],
    onKeep: fn(),
    onUndo: fn(),
  },
  render: (args) => (
    <div style={{ "max-inline-size": "32rem" }}>
      <ChangeReview {...args} />
    </div>
  ),
} satisfies Meta<typeof ChangeReview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const NothingLeft: Story = {
  args: { changes: [change("1", "Project name", "Apollo", "Atlas", { status: "kept" })] },
};

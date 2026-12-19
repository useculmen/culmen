import "@culmen/css/activity-log.css";
import spec from "@culmen/core/specs/activity-log";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActivityLog } from "./activity-log.tsx";

const meta = {
  title: "Agentic/ActivityLog",
  component: ActivityLog,
  parameters: { spec },
  args: {
    "aria-label": "Agent activity",
    entries: [
      { title: "Read the failing test", detail: "upload.test.ts", time: "10:41" },
      { title: "Searched for the retry helper", detail: "4 matches in 2 files", time: "10:42" },
      { title: "Fixed the retry loop", detail: "2 files changed", time: "10:43", tone: "success" },
      { title: "Test run failed", detail: "3 of 128 tests failed", time: "10:44", tone: "danger" },
      { title: "Reading the test output", time: "10:44" },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <ActivityLog {...args} />
    </div>
  ),
} satisfies Meta<typeof ActivityLog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

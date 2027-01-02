import "@culmen/css/activity-log.css";
import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import type { ActivityEntry } from "@culmen/core";
import { undoEntries, undoNow } from "@culmen/conformance/samples/undo-deadline";
import spec from "@culmen/core/specs/activity-log";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Stack } from "../stack/stack.tsx";
import { ActivityLog } from "./activity-log.tsx";

const meta = {
  title: "Components/Data display/ActivityLog",
  component: ActivityLog,
  parameters: { spec },
  args: {
    "aria-label": "Agent activity",
    entries: [
      { title: "Read the failing test", description: "upload.test.ts", time: "10:41" },
      {
        title: "Searched for the retry helper",
        description: "4 matches in 2 files",
        time: "10:42",
      },
      {
        title: "Fixed the retry loop",
        description: "2 files changed",
        time: "10:43",
        tone: "success",
      },
      {
        title: "Test run failed",
        description: "3 of 128 tests failed",
        time: "10:44",
        tone: "danger",
      },
      { title: "Reading the test output", time: "10:44" },
    ],
  },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <ActivityLog {...args} />
    </Stack>
  ),
} satisfies Meta<typeof ActivityLog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const steps: ActivityEntry[] = [
  { title: "Read the failing test", description: "upload.test.ts", time: "10:41" },
  { title: "Searched for the retry helper", description: "4 matches in 2 files", time: "10:42" },
  { title: "Fixed the retry loop", description: "2 files changed", time: "10:43", tone: "success" },
  { title: "Test run failed", description: "3 of 128 tests failed", time: "10:44", tone: "danger" },
];

export const AddsEntries: Story = {
  render: (args) => {
    const [count, setCount] = createSignal(2);
    return (
      <Stack gap="4" align="start" style={{ "inline-size": "22rem" }}>
        <Button
          variant="outline"
          disabled={count() >= steps.length}
          onClick={() => setCount((shown) => shown + 1)}
        >
          Run the next step
        </Button>
        <ActivityLog {...args} entries={steps.slice(0, count())} />
      </Stack>
    );
  },
};

export const LongEntries: Story = {
  args: {
    entries: [
      {
        title: "Searched every package for the retry helper that wraps the upload client",
        description:
          "packages/uploads/src/retry-with-exponential-backoff-and-jitter-for-multipart-uploads.ts",
        time: "10:42",
      },
      {
        title: "Test run failed",
        description: "Expected the second attempt to wait 400 ms but it waited 0 ms and then threw",
        time: "10:44",
        tone: "danger",
      },
    ],
  },
};

export const UndoesEntries: Story = {
  args: { entries: undoEntries, now: () => undoNow, onUndo: fn() },
};

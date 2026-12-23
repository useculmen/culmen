import "@culmen/css/run-tree.css";
import spec from "@culmen/core/specs/run-tree";
import { runStatuses, type RunRow } from "@culmen/core";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { RunTree } from "./run-tree.tsx";

const runs: RunRow[] = [
  {
    id: "release",
    title: "Prepare release 2.4",
    agent: "Release agent",
    status: "waiting",
    waiting: 3,
    children: [
      {
        id: "tests",
        title: "Fix the flaky upload test",
        agent: "Test agent",
        status: "running",
        waiting: 2,
        children: [
          { id: "repro", title: "Reproduce it 50 times", status: "done" },
          { id: "patch", title: "Patch the retry loop", status: "waiting", waiting: 2 },
        ],
      },
      { id: "notes", title: "Write the release notes", agent: "Docs agent", status: "done" },
    ],
  },
  { id: "deps", title: "Update dependencies", agent: "Upkeep agent", status: "canceled" },
];

const meta = {
  title: "Components/Agents/RunTree",
  component: RunTree,
  parameters: { spec },
  args: { items: runs, defaultValue: "tests" },
  render: (args) => (
    <div style={{ "max-inline-size": "24rem" }}>
      <RunTree {...args} />
    </div>
  ),
} satisfies Meta<typeof RunTree>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NestedRuns: Story = {};

export const ClosedBranch: Story = { args: { defaultExpanded: ["release"] } };

export const EveryState: Story = {
  args: {
    items: runStatuses.map((state) => ({
      id: state,
      title: `A run with the state ${state}`,
      status: state,
    })),
    defaultValue: null,
  },
};

export const LongText: Story = {
  args: {
    items: [
      {
        id: "long",
        title:
          "Replace the retry loop in packages/upload/src/resumable-multipart-upload-controller.ts",
        agent: "Refactoring agent for the upload service",
        status: "failed",
        waiting: 12,
        children: [
          {
            id: "child",
            title: "Check every caller of the old loop in the three packages that use it",
            status: "running",
            children: [
              {
                id: "grandchild",
                title: "Read the callers in the mobile app",
                agent: "Search agent",
                status: "waiting",
                waiting: 12,
              },
            ],
          },
        ],
      },
    ],
    defaultValue: "long",
  },
};

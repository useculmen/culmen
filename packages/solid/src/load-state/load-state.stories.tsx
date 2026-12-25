import "@culmen/css/button.css";
import "@culmen/css/empty.css";
import "@culmen/css/load-state.css";
import "@culmen/css/skeleton.css";
import spec from "@culmen/core/specs/load-state";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Empty } from "../empty/empty.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { LoadState } from "./load-state.tsx";

const meta = {
  title: "Components/Feedback/LoadState",
  component: LoadState,
  parameters: { spec },
  args: {
    label: "Projects",
    status: "done",
    empty: false,
    onRetry: fn(),
    onClear: fn(),
    style: { "inline-size": "min(22rem, 100vw - 2rem)" },
    children: "Atlas, Beacon and Cedar",
  },
} satisfies Meta<typeof LoadState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Loading: Story = { args: { status: "running", empty: true } };

export const WithSkeletons: Story = {
  args: { status: "running", empty: true },
  render: (args) => (
    <LoadState
      {...args}
      placeholder={
        <>
          <Skeleton shape="text" />
          <Skeleton shape="text" />
          <Skeleton shape="text" />
        </>
      }
    />
  ),
};

export const Updating: Story = {
  args: { status: "running" },
  parameters: { ready: ".culmen-load-state__updating" },
};

export const Failed: Story = { args: { status: "failed", empty: true } };

export const OutOfDate: Story = { args: { status: "failed" } };

export const NothingMatches: Story = { args: { empty: true, filtered: true } };

export const NothingYet: Story = {
  args: { empty: true },
  render: (args) => (
    <LoadState
      {...args}
      emptyState={
        <Empty
          title="No projects yet"
          description="Create a project to start tracking work."
          actions={<Button>Create project</Button>}
        />
      }
    />
  ),
};

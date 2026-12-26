import "@culmen/css/job-tray.css";
import { endedJobs, manyJobs, runningJobs } from "@culmen/conformance/samples/jobs";
import { browserStore } from "@culmen/core";
import { createJobList, isJobs, type Job } from "@culmen/core/engines/jobs";
import spec from "@culmen/core/specs/job-tray";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ReactNode } from "react";
import { JobTray, type JobTrayProps } from "./index.ts";

function useServer(first: readonly Job[]) {
  const [jobs, setJobs] = useState(first);
  const change = (id: string, next: Partial<Job>) =>
    setJobs((all) => all.map((job) => (job.id === id ? { ...job, ...next } : job)));
  return {
    jobs,
    onCancel: (id: string) => {
      setTimeout(() => change(id, { status: "canceled", endedAt: Date.now() }), 800);
    },
    onRetry: (id: string) => change(id, { status: "running", canCancel: true }),
    onDismiss: (id: string) => setJobs((all) => all.filter((job) => job.id !== id)),
    onClear: () =>
      setJobs((all) => all.filter(({ status }) => status === "running" || status === "paused")),
  };
}

const keep = browserStore<readonly Job[]>("culmen-story-jobs", {
  fallback: () => [],
  accept: isJobs,
});

function Header({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        minBlockSize: "34rem",
        inlineSize: "min(26rem, 100vw - 2rem)",
      }}
    >
      {children}
    </div>
  );
}

function KeptTray() {
  const [list] = useState(() => createJobList({ keep }));
  return (
    <Header>
      <JobTray list={list} defaultOpen />
    </Header>
  );
}

function Tray({ jobs = [], ...rest }: JobTrayProps) {
  return (
    <Header>
      <JobTray {...useServer(jobs)} {...rest} />
    </Header>
  );
}

function Inline() {
  return (
    <div style={{ maxInlineSize: "32rem" }}>
      <JobTray.List {...useServer([...runningJobs, ...endedJobs])} label="Imports and exports" />
    </div>
  );
}

const meta = {
  title: "Components/Feedback/JobTray",
  component: JobTray,
  parameters: { spec },
  render: (args) => <Tray {...args} />,
} satisfies Meta<typeof JobTray>;

export default meta;

type Story = StoryObj<typeof meta>;

const tall = { screenshot: { width: 480, height: 640 } };

export const Running: Story = {
  args: { jobs: runningJobs, defaultOpen: true },
  parameters: tall,
};

export const Mixed: Story = {
  args: { jobs: [...runningJobs.slice(0, 1), ...endedJobs], defaultOpen: true },
  parameters: tall,
};

export const Empty: Story = {
  render: () => <KeptTray />,
  parameters: tall,
};

export const InlineList: Story = {
  render: () => <Inline />,
};

export const ManyFinished: Story = {
  args: { jobs: manyJobs, defaultOpen: true },
  parameters: tall,
};

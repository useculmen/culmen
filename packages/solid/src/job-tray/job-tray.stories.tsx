import "@culmen/css/job-tray.css";
import { endedJobs, manyJobs, runningJobs } from "@culmen/conformance/samples/jobs";
import { browserStore } from "@culmen/core";
import { createJobList, isJobs, type Job } from "@culmen/core/engines/jobs";
import spec from "@culmen/core/specs/job-tray";
import { createSignal, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { JobTray } from "./job-tray.tsx";

const serverOf = (first: readonly Job[]) => {
  const [jobs, setJobs] = createSignal(first);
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
};

const keep = browserStore<readonly Job[]>("culmen-story-jobs", {
  fallback: () => [],
  accept: isJobs,
});

function Header(props: { children: JSX.Element }) {
  return (
    <div
      style={{
        display: "flex",
        "justify-content": "flex-end",
        "min-block-size": "34rem",
        "inline-size": "min(26rem, 100vw - 2rem)",
      }}
    >
      {props.children}
    </div>
  );
}

function KeptTray() {
  const list = createJobList({ keep });
  return (
    <Header>
      <JobTray list={list} defaultOpen />
    </Header>
  );
}

const meta = {
  title: "Components/Feedback/JobTray",
  component: JobTray,
  parameters: { spec },
  render: (args) => {
    const server = serverOf(args.jobs ?? []);
    const rest = omit(args, "jobs");
    return (
      <Header>
        <JobTray {...server} {...rest} jobs={server.jobs()} />
      </Header>
    );
  },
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
  render: () => {
    const server = serverOf([...runningJobs, ...endedJobs]);
    return (
      <div style={{ "max-inline-size": "32rem" }}>
        <JobTray.List {...server} jobs={server.jobs()} label="Imports and exports" />
      </div>
    );
  },
};

export const ManyFinished: Story = {
  args: { jobs: manyJobs, defaultOpen: true },
  parameters: tall,
};

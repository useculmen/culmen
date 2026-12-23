import "@culmen/css/run-timeline.css";
import spec from "@culmen/core/specs/run-timeline";
import type { RunTimelineRow } from "@culmen/core";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { RunTimeline } from "./run-timeline.tsx";

const minute = 60_000;

const at = (minutes: number) => Date.UTC(2026, 7, 20, 10, 24) + minutes * minute;

const runs: RunTimelineRow[] = [
  {
    id: "billing",
    title: "Move billing to the new API",
    agent: "Billing agent",
    status: "waiting",
    start: at(0),
    spans: [
      { status: "running", start: at(0), end: at(9) },
      { status: "waiting", start: at(9), end: at(11.2) },
      { status: "running", start: at(11.2), end: at(17.4) },
      { status: "waiting", start: at(17.4) },
    ],
    children: [
      {
        id: "schema",
        title: "Copy the invoice table",
        agent: "Schema helper",
        status: "done",
        start: at(3),
        spans: [
          { status: "running", start: at(3), end: at(8) },
          { status: "failed", start: at(8), end: at(8.8) },
          { status: "running", start: at(8.8), end: at(14.6) },
        ],
        children: [
          {
            id: "schema-read",
            title: "read_schema",
            kind: "tool-call",
            status: "done",
            start: at(3.4),
            spans: [{ status: "running", start: at(3.4), end: at(4) }],
          },
          {
            id: "schema-copy",
            title: "copy_rows",
            kind: "tool-call",
            status: "done",
            start: at(9),
            spans: [{ status: "running", start: at(9), end: at(14.2) }],
          },
        ],
      },
      {
        id: "tests",
        title: "Compare the totals",
        agent: "Test helper",
        status: "done",
        start: at(12),
        spans: [{ status: "running", start: at(12), end: at(19.4) }],
      },
    ],
  },
];

const meta = {
  title: "Components/Agents/RunTimeline",
  component: RunTimeline,
  parameters: { spec },
  args: { items: runs, end: at(24), defaultTime: at(15), defaultValue: "schema" },
  render: (args) => (
    <div style={{ "inline-size": "min(60rem, 100vw - 2rem)" }}>
      <RunTimeline {...args} />
    </div>
  ),
} satisfies Meta<typeof RunTimeline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Replay: Story = {};

export const ToolCalls: Story = {
  render: () => (
    <div style={{ "inline-size": "min(60rem, 100vw - 2rem)" }}>
      <RunTimeline items={runs} end={at(24)} defaultExpanded={["billing", "schema"]} />
    </div>
  ),
};

export const EveryStatus: Story = {
  args: {
    items: [
      { id: "idle", title: "Not started", status: "idle", start: at(0), spans: [] },
      {
        id: "running",
        title: "Still working",
        status: "running",
        start: at(1),
        spans: [{ status: "running", start: at(1) }],
      },
      {
        id: "waiting",
        title: "Waiting for a person",
        status: "waiting",
        start: at(2),
        spans: [{ status: "waiting", start: at(2) }],
      },
      {
        id: "paused",
        title: "Paused",
        status: "paused",
        start: at(1),
        spans: [
          { status: "running", start: at(1), end: at(4) },
          { status: "paused", start: at(4) },
        ],
      },
      {
        id: "failed",
        title: "Failed at the end",
        status: "failed",
        start: at(1),
        spans: [
          { status: "running", start: at(1), end: at(6) },
          { status: "failed", start: at(6), end: at(6) },
        ],
      },
      {
        id: "canceled",
        title: "Canceled",
        status: "canceled",
        start: at(3),
        spans: [{ status: "running", start: at(3), end: at(5) }],
      },
    ],
    end: at(8),
    defaultValue: null,
  },
};

export const LongText: Story = {
  args: {
    items: [
      {
        id: "long",
        title: "Replace the retry loop in packages/upload/src/resumable-multipart-upload.ts",
        agent: "Refactoring agent for the upload service",
        status: "running",
        start: at(0),
        spans: [{ status: "running", start: at(0) }],
      },
    ],
    end: at(60 * 30),
    defaultValue: null,
  },
};

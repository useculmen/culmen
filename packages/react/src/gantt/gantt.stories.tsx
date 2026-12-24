import "@culmen/css/gantt.css";
import spec from "@culmen/core/specs/gantt";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Gantt } from "./gantt.tsx";
import type { GanttTask } from "./types.ts";

const workdays = [1, 2, 3, 4, 5] as const;

const few: GanttTask[] = [
  { id: "design", label: "Design", start: "2027-03-01", end: "2027-03-05", progress: 100 },
  { id: "build", label: "Build", start: "2027-03-08", end: "2027-03-19", waitsFor: ["design"] },
  { id: "test", label: "Test", start: "2027-03-22", end: "2027-03-26", waitsFor: ["build"] },
  { id: "launch", label: "Launch", start: "2027-03-29", waitsFor: ["test"] },
];

const website: GanttTask[] = [
  { id: "plan", label: "Plan" },
  {
    id: "talk",
    label: "Talk to customers",
    parent: "plan",
    start: "2027-03-01",
    end: "2027-03-05",
    progress: 100,
  },
  {
    id: "scope",
    label: "Agree the scope",
    parent: "plan",
    start: "2027-03-08",
    end: "2027-03-10",
    waitsFor: ["talk"],
    progress: 100,
  },
  { id: "design", label: "Design" },
  {
    id: "wires",
    label: "Wireframes",
    parent: "design",
    start: "2027-03-11",
    end: "2027-03-17",
    waitsFor: ["scope"],
    progress: 60,
  },
  {
    id: "visual",
    label: "Visual design",
    parent: "design",
    start: "2027-03-18",
    end: "2027-03-26",
    waitsFor: ["wires"],
  },
  {
    id: "copy",
    label: "Write the copy",
    parent: "design",
    start: "2027-03-11",
    end: "2027-03-16",
    waitsFor: ["scope"],
    progress: 40,
  },
  { id: "build", label: "Build" },
  {
    id: "pages",
    label: "Build the pages",
    parent: "build",
    start: "2027-03-29",
    end: "2027-04-09",
    waitsFor: ["visual", "copy"],
  },
  {
    id: "forms",
    label: "Connect the forms",
    parent: "build",
    start: "2027-04-07",
    end: "2027-04-13",
    waitsFor: ["pages"],
  },
  {
    id: "check",
    label: "Check with a screen reader",
    parent: "build",
    start: "2027-04-14",
    end: "2027-04-16",
    waitsFor: ["forms"],
  },
  { id: "launch", label: "Launch", start: "2027-04-19", waitsFor: ["check"] },
];

const meta = {
  title: "Components/Data display/Gantt",
  component: Gantt,
  parameters: { spec, screenshot: { width: 1000, height: 640 } },
  args: {
    "aria-label": "Launch plan",
    defaultTasks: few,
    calendar: { workdays },
    now: "2027-03-18",
  },
  render: (args) => (
    <div style={{ inlineSize: "min(58rem, 100vi - 2rem)", blockSize: "36rem" }}>
      <Gantt {...args} />
    </div>
  ),
} satisfies Meta<typeof Gantt<GanttTask>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Project: Story = { args: { defaultTasks: website } };

export const Days: Story = { args: { defaultTasks: website, defaultScale: "day" } };

export const Months: Story = {
  args: { defaultTasks: website, defaultScale: "month", defaultCollapsed: ["plan"] },
};

export const Critical: Story = { args: { defaultTasks: website, critical: true } };

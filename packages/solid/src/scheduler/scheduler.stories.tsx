import "@culmen/css/button.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/field.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/popover.css";
import "@culmen/css/scheduler.css";
import "@culmen/css/time-field.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import spec from "@culmen/core/specs/scheduler";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Scheduler, type ScheduledEvent } from "./scheduler.tsx";

const events: ScheduledEvent[] = [
  { id: "offsite", title: "Team offsite", start: "2027-03-25", end: "2027-03-26" },
  { id: "freeze", title: "Code freeze", start: "2027-03-24", end: "2027-03-29", tone: "danger" },
  { id: "standup", title: "Standup", start: "2027-03-22T09:00", end: "2027-03-22T09:15" },
  { id: "review", title: "Design review", start: "2027-03-22T10:00", end: "2027-03-22T11:30" },
  { id: "call", title: "Customer call", start: "2027-03-22T10:30", end: "2027-03-22T11:15" },
  { id: "lunch", title: "Team lunch", start: "2027-03-23T12:00", end: "2027-03-23T13:00" },
  {
    id: "demo",
    title: "Demo day",
    start: "2027-03-24T13:30",
    end: "2027-03-24T15:00",
    tone: "success",
  },
  { id: "retro", title: "Retrospective", start: "2027-03-26T11:00", end: "2027-03-26T12:00" },
];

const few: ScheduledEvent[] = [
  { id: "offsite", title: "Offsite", start: "2027-03-25", end: "2027-03-26" },
  { id: "standup", title: "Standup", start: "2027-03-22T09:00", end: "2027-03-22T09:30" },
  { id: "review", title: "Review", start: "2027-03-22T09:15", end: "2027-03-22T11:00" },
  { id: "lunch", title: "Lunch", start: "2027-03-23T12:00Z", end: "2027-03-23T13:00Z" },
];

const more: ScheduledEvent[] = [
  ...events,
  { id: "plan", title: "Planning", start: "2027-03-10T09:00", end: "2027-03-10T10:00" },
  { id: "pay", title: "Payroll", start: "2027-03-10T10:00", end: "2027-03-10T10:30" },
  { id: "hire", title: "Interview", start: "2027-03-10T11:00", end: "2027-03-10T12:00" },
  { id: "sync", title: "Weekly sync", start: "2027-03-10T13:00", end: "2027-03-10T13:30" },
  { id: "book", title: "Book club", start: "2027-03-10T16:00", end: "2027-03-10T17:00" },
  { id: "trip", title: "Trade fair", start: "2027-03-05", end: "2027-03-09", tone: "success" },
];

const repeating: ScheduledEvent[] = [
  {
    id: "standup",
    title: "Standup",
    start: "2027-03-01T09:00",
    end: "2027-03-01T09:30",
    repeat: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
    except: ["2027-03-24T09:00"],
  },
  {
    id: "standup-late",
    title: "Standup",
    start: "2027-03-26T14:00",
    end: "2027-03-26T14:30",
    series: "standup",
    occurrence: "2027-03-26T09:00",
  },
  {
    id: "one-on-one",
    title: "One-on-one",
    start: "2027-03-09T11:00",
    end: "2027-03-09T12:00",
    repeat: "FREQ=WEEKLY;INTERVAL=2",
  },
  {
    id: "release",
    title: "Release day",
    start: "2027-01-28",
    end: "2027-01-28",
    repeat: "FREQ=MONTHLY;BYDAY=-1TH",
    tone: "success",
  },
  { id: "review", title: "Design review", start: "2027-03-24T10:00", end: "2027-03-24T11:30" },
];

const meta = {
  title: "Components/Data display/Scheduler",
  component: Scheduler,
  parameters: { spec, screenshot: { width: 1000, height: 640 } },
  args: {
    "aria-label": "Team calendar",
    defaultEvents: few,
    defaultDate: "2027-03-22",
    timeZone: "UTC",
    now: "2027-03-23T10:20",
  },
  render: (args) => (
    <div style={{ "inline-size": "min(58rem, 100vi - 2rem)", "block-size": "36rem" }}>
      <Scheduler {...args} />
    </div>
  ),
} satisfies Meta<typeof Scheduler<ScheduledEvent>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Week: Story = { args: { defaultEvents: events } };

export const Day: Story = { args: { defaultView: "day", defaultEvents: events } };

export const Month: Story = { args: { defaultView: "month", defaultEvents: more } };

export const Agenda: Story = {
  args: { defaultView: "agenda", defaultEvents: events },
  parameters: { phoneHeight: 640 },
};

export const Repeating: Story = {
  args: { defaultEvents: repeating, repeatable: true },
  parameters: { phoneHeight: 640 },
};

export const EventDetails: Story = {
  render: () => (
    <div style={{ "inline-size": "min(58rem, 100vi - 2rem)", "block-size": "36rem" }}>
      <Scheduler
        aria-label="Team calendar"
        defaultEvents={events}
        defaultDate="2027-03-22"
        now="2027-03-23T10:20"
        toolbar={
          <Button size="sm" variant="solid">
            Add event
          </Button>
        }
      >
        {() => "Room 4, and a video link for people at home."}
      </Scheduler>
    </div>
  ),
};

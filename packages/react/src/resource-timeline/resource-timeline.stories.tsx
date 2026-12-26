import "@culmen/css/avatar.css";
import "@culmen/css/button.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/field.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/native-select.css";
import "@culmen/css/popover.css";
import "@culmen/css/resource-timeline.css";
import "@culmen/css/time-field.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import type { ScheduledEvent } from "@culmen/core/engines/time";
import spec from "@culmen/core/specs/resource-timeline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "../avatar/index.ts";
import { Button } from "../button/button.tsx";
import { ResourceTimeline } from "./resource-timeline.tsx";
import type { ScheduleResource } from "./types.ts";

const few: ScheduledEvent[] = [
  { id: "desk", title: "Desk", start: "2027-03-22T09:00", end: "2027-03-22T12:00" },
  {
    id: "early",
    title: "Early",
    start: "2027-03-22T06:00",
    end: "2027-03-22T14:00",
    resource: "ana",
  },
  {
    id: "call",
    title: "Call",
    start: "2027-03-22T10:00",
    end: "2027-03-22T11:00",
    resource: "ana",
  },
  { id: "leave", title: "Leave", start: "2027-03-24", end: "2027-03-26", resource: "ben" },
];

const team: ScheduleResource[] = [
  { id: "ana", label: "Ana Costa" },
  { id: "ben", label: "Ben Ito" },
  { id: "chi", label: "Chi Okafor" },
  { id: "dev", label: "Dev Rao" },
  { id: "eva", label: "Eva Lind" },
];

const shift = (
  resource: string,
  day: number,
  from: string,
  to: string,
  title: string,
): ScheduledEvent => ({
  id: `${resource}-${day}-${from}`,
  title,
  resource,
  start: `2027-03-${day}T${from}`,
  end: `2027-03-${day}T${to}`,
});

const shifts: ScheduledEvent[] = [
  { id: "cover", title: "Cover", start: "2027-03-25T14:00", end: "2027-03-25T22:00" },
  { id: "stock", title: "Stock take", start: "2027-03-23T08:00", end: "2027-03-23T12:00" },
  ...["ana", "ben"].flatMap((who) =>
    [22, 23, 24].map((day) => shift(who, day, "06:00", "14:00", "Early")),
  ),
  ...["chi", "dev"].flatMap((who) =>
    [22, 23, 24, 25].map((day) => shift(who, day, "14:00", "22:00", "Late")),
  ),
  shift("ana", 23, "10:00", "11:00", "Training"),
  {
    id: "leave",
    title: "Holiday",
    start: "2027-03-25",
    end: "2027-03-28",
    resource: "ben",
    tone: "success",
  },
  {
    id: "sick",
    title: "Sick",
    start: "2027-03-22",
    end: "2027-03-23",
    resource: "eva",
    tone: "danger",
  },
];

const rooms: ScheduleResource[] = [
  { id: "garden", label: "Garden room" },
  { id: "attic", label: "Attic" },
  { id: "studio", label: "Studio" },
];

const bookings: ScheduledEvent[] = [
  shift("garden", 23, "09:00", "10:30", "Interview"),
  shift("garden", 23, "13:00", "14:00", "Budget"),
  shift("attic", 23, "10:00", "12:00", "Workshop"),
  shift("attic", 23, "11:30", "12:30", "Design review"),
  shift("studio", 23, "15:00", "17:00", "Recording"),
];

const repeating: ScheduledEvent[] = [
  {
    id: "early",
    title: "Early",
    start: "2027-03-01T06:00",
    end: "2027-03-01T14:00",
    repeat: "FREQ=WEEKLY;BYDAY=MO,TU,WE",
    resource: "ana",
  },
  {
    id: "late",
    title: "Late",
    start: "2027-03-03T14:00",
    end: "2027-03-03T22:00",
    repeat: "FREQ=WEEKLY;BYDAY=WE,TH,FR",
    except: ["2027-03-25T14:00"],
    resource: "ben",
  },
  {
    id: "training",
    title: "Training",
    start: "2027-02-25",
    end: "2027-02-25",
    repeat: "FREQ=MONTHLY;BYDAY=-1TH",
    resource: "chi",
    tone: "success",
  },
];

const meta = {
  title: "Components/Data display/ResourceTimeline",
  component: ResourceTimeline,
  parameters: { spec, screenshot: { width: 1000, height: 640 } },
  args: {
    "aria-label": "Shifts",
    resourceLabel: "Team",
    resources: [
      { id: "ana", label: "Ana" },
      { id: "ben", label: "Ben" },
      { id: "chi", label: "Chi" },
    ],
    defaultEvents: few,
    defaultDate: "2027-03-22",
    now: "2027-03-23T10:20",
  },
  render: (args) => (
    <div style={{ inlineSize: "min(58rem, 100vi - 2rem)", blockSize: "30rem" }}>
      <ResourceTimeline {...args} />
    </div>
  ),
} satisfies Meta<typeof ResourceTimeline<ScheduledEvent, ScheduleResource>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Repeating: Story = {
  args: { defaultView: "week", defaultEvents: repeating, repeatable: true },
};

export const Shifts: Story = {
  render: () => (
    <div style={{ inlineSize: "min(58rem, 100vi - 2rem)", blockSize: "30rem" }}>
      <ResourceTimeline
        aria-label="Shifts"
        resourceLabel="Team"
        resources={team}
        resourceContent={(person) => (
          <>
            <Avatar name={person.label} size="sm" aria-hidden="true" />
            {person.label}
          </>
        )}
        defaultEvents={shifts}
        defaultDate="2027-03-22"
        now="2027-03-23T10:20"
        toolbar={
          <Button size="sm" variant="solid">
            Add shift
          </Button>
        }
      />
    </div>
  ),
};

export const Rooms: Story = {
  args: {
    "aria-label": "Room bookings",
    resourceLabel: "Room",
    resources: rooms,
    defaultEvents: bookings,
    defaultDate: "2027-03-23",
    defaultView: "day",
  },
};

export const Month: Story = {
  args: { resources: team, defaultEvents: shifts, defaultView: "month" },
};

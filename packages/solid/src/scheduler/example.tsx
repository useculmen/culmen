import "@culmen/css/scheduler.css";
import { type ScheduledEvent, Scheduler } from "./scheduler.tsx";

const events: ScheduledEvent[] = [
  { id: "offsite", title: "Offsite", start: "2027-03-25", end: "2027-03-26" },
  { id: "standup", title: "Standup", start: "2027-03-22T09:00", end: "2027-03-22T09:30" },
];

export function Example() {
  return <Scheduler aria-label="Team calendar" defaultEvents={events} defaultDate="2027-03-22" />;
}

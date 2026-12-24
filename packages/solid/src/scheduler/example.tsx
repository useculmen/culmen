import "@culmen/css/scheduler.css";
import { createSignal } from "solid-js";
import { type ScheduledEvent, Scheduler } from "./scheduler.tsx";

const planned: ScheduledEvent[] = [
  { id: "offsite", title: "Offsite", start: "2027-03-25", end: "2027-03-26" },
  { id: "standup", title: "Standup", start: "2027-03-22T09:00", end: "2027-03-22T09:30" },
];

export function Example() {
  const [events, setEvents] = createSignal(planned);
  return (
    <Scheduler
      aria-label="Team calendar"
      events={events()}
      onEventsChange={setEvents}
      defaultDate="2027-03-22"
    />
  );
}

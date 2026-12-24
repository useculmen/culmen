"use client";

import "@culmen/css/resource-timeline.css";
import type { ScheduledEvent } from "@culmen/core/engines/time";
import { ResourceTimeline } from "./resource-timeline.tsx";

const shifts: ScheduledEvent[] = [
  {
    id: "early",
    title: "Early",
    start: "2027-03-22T06:00",
    end: "2027-03-22T14:00",
    resource: "ana",
  },
  { id: "leave", title: "Leave", start: "2027-03-24", end: "2027-03-26", resource: "ben" },
];

export function Example() {
  return (
    <ResourceTimeline
      aria-label="Shifts"
      resourceLabel="Team"
      resources={[
        { id: "ana", label: "Ana" },
        { id: "ben", label: "Ben" },
      ]}
      defaultEvents={shifts}
      defaultDate="2027-03-22"
    />
  );
}

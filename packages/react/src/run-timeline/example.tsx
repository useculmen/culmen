"use client";

import "@culmen/css/run-timeline.css";
import type { RunTimelineRow } from "@culmen/core";
import { RunTimeline } from "./index.ts";

const at = (minutes: number) => Date.UTC(2026, 7, 20, 10, 24 + minutes);

const runs: RunTimelineRow[] = [
  {
    id: "billing",
    title: "Move billing to the new API",
    agent: "Billing agent",
    status: "waiting",
    start: at(0),
    spans: [
      { status: "running", start: at(0), end: at(9) },
      { status: "waiting", start: at(9) },
    ],
    children: [
      {
        id: "schema",
        title: "Copy the invoice table",
        status: "done",
        start: at(3),
        spans: [{ status: "running", start: at(3), end: at(8) }],
      },
    ],
  },
];

export function Example() {
  return <RunTimeline items={runs} end={at(24)} defaultTime={at(15)} />;
}

"use client";

import "@culmen/css/log-viewer.css";
import { LogViewer } from "./index.ts";

const lines = [
  {
    id: "1",
    time: "2027-01-14T09:41:03.120Z",
    level: "info",
    source: "api",
    text: "GET /orders 200 in 18 ms",
  },
  {
    id: "2",
    time: "2027-01-14T09:41:04.530Z",
    level: "error",
    source: "worker",
    text: "The bank did not answer within 30 seconds",
  },
] as const;

export function Example() {
  return <LogViewer aria-label="Shop server" lines={lines} live />;
}

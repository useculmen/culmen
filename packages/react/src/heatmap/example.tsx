"use client";

import "@culmen/css/heatmap.css";
import { Heatmap } from "./heatmap.tsx";

const calls = [
  { day: "Monday", hour: "09:00", calls: 12 },
  { day: "Monday", hour: "13:00", calls: 31 },
  { day: "Tuesday", hour: "09:00", calls: 8 },
  { day: "Tuesday", hour: "13:00", calls: 24 },
];

export function Example() {
  return (
    <Heatmap caption="Support calls by day and hour" data={calls} x="hour" y="day" value="calls" />
  );
}

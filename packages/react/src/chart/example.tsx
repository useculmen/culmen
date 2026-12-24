"use client";

import "@culmen/css/chart.css";
import { Chart } from "./chart.tsx";

const visitors = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
];

export function Example() {
  return (
    <Chart
      aria-label="Visitors by month"
      data={visitors}
      x="month"
      xLabel="Month"
      series={[
        { key: "desktop", label: "Desktop" },
        { key: "mobile", label: "Mobile" },
      ]}
    />
  );
}

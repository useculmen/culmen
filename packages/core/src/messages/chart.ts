import type { MessageGroup } from "../translate.ts";

export const chartMessages = {
  "chart.endAxis": "{label} (right axis)",
  "chart.increase": "Increase",
  "chart.decrease": "Decrease",
  "chart.total": "Total",
  "chart.runningTotal": "Running total",
  "chart.showData": "Show data",
  "chart.bar": "bar",
  "chart.line": "line",
  "chart.area": "area",
  "chart.pie": "pie",
  "chart.donut": "donut",
  "chart.radar": "radar",
  "chart.radial": "radial",
  "chart.scatter": "scatter",
  "chart.waterfall": "waterfall",
  "chart.summary": "{kinds} chart of {names}.",
  "chart.summaryRange": "{kinds} chart of {names}, {from} to {to}.",
} as const satisfies MessageGroup;

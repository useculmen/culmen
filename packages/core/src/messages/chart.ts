import type { MessageGroup } from "../translate.ts";

export const chartMessages = {
  "chart.endAxis": "{label} (right axis)",
  "chart.increase": "Increase",
  "chart.decrease": "Decrease",
  "chart.total": "Total",
  "chart.runningTotal": "Running total",
  "chart.showData": "Show data",
} as const satisfies MessageGroup;

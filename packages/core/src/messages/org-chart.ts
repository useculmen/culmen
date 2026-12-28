import type { MessageGroup } from "../translate.ts";

export const orgChartMessages = {
  "orgChart.label": "Org chart",
  "orgChart.find": "Find a person",
  "orgChart.empty": "Nobody to show yet.",
  "orgChart.reports": { one: "{count} direct report", other: "{count} direct reports" },
} as const satisfies MessageGroup;

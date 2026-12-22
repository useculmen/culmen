import type { MessageGroup } from "../translate.ts";

export const filterBarMessages = {
  "filterBar.label": "Filters",
  "filterBar.condition": "Condition",
  "filterBar.value": "Value",
  "filterBar.from": "From",
  "filterBar.to": "To",
  "filterBar.remove": "Remove the {field} filter",
  "filterBar.clear": "Clear filters",
  "filterBar.results": { one: "{count} result", other: "{count} results" },
} as const satisfies MessageGroup;

import type { BlockSpec } from "./index.ts";

export default {
  name: "Data and settings",
  summary:
    "A members table with filters, groups, column choice and actions on selected rows, and settings in tabs with switches, choices and text fields.",
  components: [
    "badge",
    "button",
    "data-table",
    "filter-bar",
    "icon",
    "icon-button",
    "input-group",
    "radio-group",
    "switch",
    "tabs",
    "text-area",
    "text-field",
    "visually-hidden",
  ],
} as const satisfies BlockSpec;

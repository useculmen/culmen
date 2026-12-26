import type { BlockSpec } from "./index.ts";

export default {
  name: "Data and settings",
  summary:
    "A members table with filters, groups, column choice, actions on selected rows and a dialog to invite people, and settings in tabs with switches, choices and text fields.",
  components: [
    "access-list",
    "badge",
    "button",
    "data-table",
    "dialog",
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

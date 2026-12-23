import type { BlockSpec } from "./index.ts";

export default {
  name: "Team calendar",
  summary:
    "The events of a team by day, week or month, as one calendar or with a row for each person, with a filter by person, a form that adds an event at the time someone pressed, and undo after each change.",
  components: [
    "app-shell",
    "avatar",
    "button",
    "date-picker",
    "dialog",
    "heading",
    "native-select",
    "resource-timeline",
    "scheduler",
    "stack",
    "text",
    "text-field",
    "time-field",
    "toast",
    "toggle",
    "toggle-group",
    "visually-hidden",
  ],
} as const satisfies BlockSpec;

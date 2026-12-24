import type { BlockSpec } from "./index.ts";

export default {
  name: "Project planner",
  summary:
    "One plan as a list, a board, a calendar and a timeline, where a change in one shows in all of them. Every view asks before a move takes linked tasks with it, and each change can be undone. A switch beside the title opens another project.",
  components: [
    "alert-dialog",
    "app-shell",
    "avatar",
    "badge",
    "board",
    "button",
    "date-picker",
    "drawer",
    "empty",
    "gantt",
    "heading",
    "native-select",
    "scheduler",
    "scope-switcher",
    "stack",
    "table",
    "text",
    "toast",
    "toggle",
    "toggle-group",
  ],
} as const satisfies BlockSpec;

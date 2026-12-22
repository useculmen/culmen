import type { BlockSpec } from "./index.ts";

export default {
  name: "Agent command center",
  summary:
    "A list of agent runs beside the open run's plan, activity and approvals, with loading, failed, empty and phone layouts.",
  components: [
    "activity-log",
    "agent-status",
    "alert",
    "app-shell",
    "approval-request",
    "button",
    "command-palette",
    "dialog",
    "empty",
    "heading",
    "icon-button",
    "kbd",
    "link-list",
    "live-region",
    "plan",
    "shortcut-list",
    "skeleton",
    "split-view",
    "stack",
    "text",
    "toast",
    "toggle",
    "toggle-group",
  ],
} as const satisfies BlockSpec;

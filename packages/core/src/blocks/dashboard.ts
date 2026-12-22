import type { BlockSpec } from "./index.ts";

export default {
  name: "Analytics dashboard",
  summary:
    "Metric tiles with sparklines, a chart per metric in tabs, a time range switch and a table of products and revenue by channel, with loading, failed, empty and translated states.",
  components: [
    "alert",
    "app-shell",
    "badge",
    "button",
    "card",
    "chart",
    "command-palette",
    "dialog",
    "empty",
    "grid",
    "heading",
    "icon-button",
    "live-region",
    "shortcut-list",
    "segmented-bar",
    "skeleton",
    "sparkline",
    "stack",
    "stat",
    "table",
    "tabs",
    "text",
    "toggle",
    "toggle-group",
  ],
} as const satisfies BlockSpec;

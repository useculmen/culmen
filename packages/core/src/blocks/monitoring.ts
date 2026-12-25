import type { BlockSpec } from "./index.ts";

export default {
  name: "Monitoring dashboard",
  summary:
    "The health of an app's services: open alerts that a person acknowledges beside the failed requests and response times against their limits, and a table of services with their parts under them. It says when the readings have stopped.",
  components: [
    "action-group",
    "alert",
    "app-shell",
    "badge",
    "button",
    "card",
    "chart",
    "data-table",
    "empty",
    "grid",
    "heading",
    "link",
    "live-region",
    "page-header",
    "scene",
    "segmented-control",
    "skeleton",
    "sparkline",
    "stack",
    "stat",
    "text",
  ],
} as const satisfies BlockSpec;

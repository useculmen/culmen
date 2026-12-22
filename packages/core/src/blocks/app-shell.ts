import type { BlockSpec } from "./index.ts";

export default {
  name: "App shell",
  summary:
    "A page frame whose sidebar groups, collapses to icons, floats, insets or sits at the end, beside a header with a breadcrumb.",
  components: [
    "badge",
    "breadcrumb",
    "card",
    "chart",
    "collapsible",
    "icon",
    "sidebar",
    "stat",
    "table",
  ],
} as const satisfies BlockSpec;

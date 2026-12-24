import type { BlockSpec } from "./index.ts";

export default {
  name: "App shell",
  summary:
    "A page frame whose sidebar groups, collapses to icons, floats, insets or sits at the end, with a switch between organizations, beside a header whose breadcrumb switches between teams and projects.",
  components: [
    "badge",
    "breadcrumb",
    "card",
    "chart",
    "collapsible",
    "scope-switcher",
    "sidebar",
    "stat",
    "table",
  ],
} as const satisfies BlockSpec;

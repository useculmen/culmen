import type { BlockSpec } from "./index.ts";

export default {
  name: "Dashboard builder",
  summary:
    "A dashboard that people arrange for themselves: they add figures, charts and tables from a menu, move and resize them, undo a removal, and save or discard the new layout.",
  components: [
    "app-shell",
    "button",
    "chart",
    "dashboard-grid",
    "heading",
    "live-region",
    "menu",
    "stack",
    "stat",
    "table",
    "text",
    "toast",
    "toggle",
    "toggle-group",
  ],
} as const satisfies BlockSpec;

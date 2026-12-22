import type { BlockSpec } from "./index.ts";

export default {
  name: "Data workspace",
  summary:
    "A list of orders to work through all day: saved views that set the filters, sorting and groups and can be changed, saved or reset, above an editable grid of two thousand rows with an agent's suggested edits, with a phone layout.",
  components: [
    "app-shell",
    "badge",
    "button",
    "data-grid",
    "filter-bar",
    "heading",
    "live-region",
    "native-select",
    "stack",
    "text",
    "toggle",
    "toggle-group",
    "visually-hidden",
  ],
} as const satisfies BlockSpec;

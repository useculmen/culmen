import type { BlockSpec } from "./index.ts";

export default {
  name: "Record page",
  summary:
    "One order on a page of its own: its number, status and next actions, the items with their total, a history of what changed, and the customer, address and payment beside them, which move below on a phone.",
  components: [
    "alert-dialog",
    "app-shell",
    "badge",
    "breadcrumb",
    "button",
    "card",
    "change-history",
    "description-list",
    "heading",
    "link",
    "stack",
    "table",
    "text",
  ],
} as const satisfies BlockSpec;

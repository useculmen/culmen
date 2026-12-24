import type { BlockSpec } from "./index.ts";

export default {
  name: "Error pages",
  summary:
    "Whole pages for an address that does not exist, a fault on the server, a page someone may not open, a lost connection and planned maintenance, and a missing record inside an app. Each says what happened, what is safe and the way on.",
  components: [
    "app-shell",
    "breadcrumb",
    "button",
    "button-link",
    "empty",
    "icon",
    "link",
    "scene",
    "text",
  ],
} as const satisfies BlockSpec;

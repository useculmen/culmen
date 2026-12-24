import type { BlockSpec } from "./index.ts";

export default {
  name: "Inbox",
  summary:
    "Folders, a searchable list of conversations and a reading pane with a reply form, with a switch between accounts, driven from the keyboard.",
  components: [
    "app-shell",
    "avatar",
    "button",
    "dialog",
    "empty",
    "icon",
    "icon-button",
    "input-group",
    "kbd",
    "link-list",
    "live-region",
    "scope-switcher",
    "shortcut-list",
    "sidebar",
    "split-view",
    "text-area",
    "toast",
    "toolbar",
    "visually-hidden",
  ],
} as const satisfies BlockSpec;

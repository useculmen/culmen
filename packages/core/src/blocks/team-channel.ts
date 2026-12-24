import type { BlockSpec } from "./index.ts";

export default {
  name: "Team channel",
  summary:
    "A channel where people and agents write to each other, with a switch between workspaces, channels and people at the side, unread messages, reactions, and a thread that opens beside the messages.",
  components: [
    "avatar",
    "avatar-group",
    "hover-card",
    "icon",
    "icon-button",
    "link-preview",
    "markdown",
    "message",
    "message-actions",
    "message-feed",
    "prompt-editor",
    "reactions",
    "scope-switcher",
    "sidebar",
    "split-view",
    "typing-indicator",
  ],
} as const satisfies BlockSpec;

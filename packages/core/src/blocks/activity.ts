import type { BlockSpec } from "./index.ts";

export default {
  name: "Activity and saved items",
  summary:
    "What happened to a person in a team chat, such as a mention or a reply, and the messages they saved. Each opens in its conversation.",
  components: [
    "avatar",
    "empty",
    "icon-button",
    "link-list",
    "markdown",
    "message",
    "message-feed",
    "prompt-editor",
    "split-view",
    "tabs",
    "toggle",
  ],
} as const satisfies BlockSpec;

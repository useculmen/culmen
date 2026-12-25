import type { BlockSpec } from "./index.ts";

export default {
  name: "Support chat",
  summary:
    "Help on every page of an app: a chat widget with a home screen for recent conversations and suggested questions, streamed answers with their sources, and a person who takes over when asked.",
  components: [
    "avatar",
    "card",
    "chat-widget",
    "conversation",
    "description-list",
    "heading",
    "link-list",
    "markdown",
    "message",
    "message-actions",
    "prompt-input",
    "sources",
    "stack",
    "suggestions",
    "text",
  ],
} as const satisfies BlockSpec;

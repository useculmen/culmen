import type { BlockSpec } from "./index.ts";

export default {
  name: "Multi-model chat",
  summary:
    "A chat that asks several models the same question, compares their responses side by side and keeps the one the person uses, beside a searchable list of chats in folders.",
  components: [
    "conversation",
    "highlight",
    "icon",
    "input-group",
    "markdown",
    "message",
    "message-actions",
    "model-picker",
    "prompt-editor",
    "response-compare",
    "sidebar",
    "visually-hidden",
  ],
} as const satisfies BlockSpec;

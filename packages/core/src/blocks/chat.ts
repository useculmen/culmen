import type { BlockSpec } from "./index.ts";

export default {
  name: "Agent chat",
  summary:
    "A conversation with an agent that shows its reasoning, tool calls, sources and an approval request above the prompt editor. A person can edit a prompt they sent and step through its versions.",
  components: [
    "agent-status",
    "approval-request",
    "button",
    "conversation",
    "markdown",
    "message",
    "message-actions",
    "message-versions",
    "prompt-editor",
    "reasoning",
    "sources",
    "suggestions",
    "text-area",
    "tool-call",
  ],
} as const satisfies BlockSpec;

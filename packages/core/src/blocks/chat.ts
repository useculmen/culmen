import type { BlockSpec } from "./index.ts";

export default {
  name: "Agent chat",
  summary:
    "A conversation with an agent that shows its reasoning, tool calls, sources and an approval request above the prompt editor.",
  components: [
    "agent-status",
    "approval-request",
    "conversation",
    "markdown",
    "message",
    "message-actions",
    "prompt-editor",
    "reasoning",
    "sources",
    "suggestions",
    "tool-call",
  ],
} as const satisfies BlockSpec;

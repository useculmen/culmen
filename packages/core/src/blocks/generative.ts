import type { BlockSpec } from "./index.ts";

export default {
  name: "Interactive responses",
  summary:
    "A conversation whose responses hold live components: plans side by side, a field that changes the next step, and an app from a tool's own server.",
  components: [
    "conversation",
    "generative-markdown",
    "mcp-app-frame",
    "message",
    "prompt-editor",
    "suggestions",
    "tool-call",
  ],
} as const satisfies BlockSpec;

import type { BlockSpec } from "./index.ts";

export default {
  name: "AI workspace",
  summary:
    "An assistant with a chat history sidebar, a conversation with tool calls, an artifact panel with the versions of a file, a command palette and keyboard shortcuts.",
  components: [
    "agent-status",
    "app-shell",
    "artifact-panel",
    "code-block",
    "command-palette",
    "conversation",
    "dialog",
    "icon",
    "icon-button",
    "kbd",
    "markdown",
    "message",
    "message-actions",
    "prompt-editor",
    "shortcut-list",
    "sidebar",
    "split-view",
    "suggestions",
    "tool-call",
  ],
} as const satisfies BlockSpec;

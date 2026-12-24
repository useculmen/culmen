import type { BlockSpec } from "./index.ts";

export default {
  name: "Agent workspace",
  summary:
    "A chat with an agent: a chat history sidebar with a switch between workspaces, a conversation with tool calls, an artifact panel with the versions of a file, a command palette and keyboard shortcuts.",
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
    "scope-switcher",
    "shortcut-list",
    "sidebar",
    "split-view",
    "suggestions",
    "tool-call",
  ],
} as const satisfies BlockSpec;

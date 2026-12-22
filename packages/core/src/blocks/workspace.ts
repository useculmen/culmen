import type { BlockSpec } from "./index.ts";

export default {
  name: "Coding agent workspace",
  summary:
    "Resizable panes with the project files, the agent's plan and status, terminal output, file changes, a diff and checkpoints.",
  components: [
    "agent-status",
    "checkpoint",
    "diff-view",
    "empty",
    "file-changes",
    "icon",
    "plan",
    "resizable",
    "tabs",
    "terminal-output",
    "tree",
  ],
} as const satisfies BlockSpec;

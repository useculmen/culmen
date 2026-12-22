import type { BlockSpec } from "./index.ts";

export default {
  name: "Run replay",
  summary:
    "A recorded run of several agents that a person plays, steps through or moves along. The open run's conversation, plan and requests show as they were at that moment.",
  components: [
    "agent-status",
    "empty",
    "heading",
    "icon-button",
    "message",
    "plan",
    "run-timeline",
    "stack",
    "text",
    "toggle",
    "toggle-group",
    "tool-call",
  ],
} as const satisfies BlockSpec;

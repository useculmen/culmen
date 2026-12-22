import type { BlockSpec } from "./index.ts";

export default {
  name: "Plan review",
  summary:
    "An agent's plan that a person comments on, sends back or approves, beside the run's budget and activity. The run log holds every version, comment and answer.",
  components: [
    "activity-log",
    "agent-status",
    "heading",
    "plan",
    "plan-review",
    "stack",
    "text",
    "usage-budget",
  ],
} as const satisfies BlockSpec;

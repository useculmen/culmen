import type { MessageGroup } from "../translate.ts";

export const planMessages = {
  "plan.pending": "Not started",
  "plan.running": "In progress",
  "plan.done": "Done",
  "plan.failed": "Failed",
  "plan.skipped": "Skipped",
} as const satisfies MessageGroup;

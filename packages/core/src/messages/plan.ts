import type { MessageGroup } from "../translate.ts";

export const planMessages = {
  "plan.pending": "Not started",
  "plan.running": "In progress",
  "plan.waiting": "Waiting for you",
  "plan.done": "Done",
  "plan.failed": "Failed",
  "plan.skipped": "Skipped",
  "plan.canceled": "Canceled",
} as const satisfies MessageGroup;

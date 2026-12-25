import type { MessageGroup } from "../translate.ts";

export const checklistMessages = {
  "checklist.count": "{done} of {total} done",
  "checklist.pending": "Not done",
  "checklist.done": "Done",
  "checklist.unavailable": "Not available yet",
  "checklist.optional": "Optional",
  "checklist.close": "Dismiss",
} as const satisfies MessageGroup;

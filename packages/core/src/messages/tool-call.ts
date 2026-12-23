import type { MessageGroup } from "../translate.ts";

export const toolCallMessages = {
  "toolCall.preparing": "Preparing",
  "toolCall.waiting": "Needs approval",
  "toolCall.running": "Running",
  "toolCall.done": "Done",
  "toolCall.failed": "Failed",
  "toolCall.denied": "Denied",
} as const satisfies MessageGroup;

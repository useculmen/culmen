import type { MessageGroup } from "../translate.ts";

export const toolCallMessages = {
  "toolCall.preparing": "Preparing",
  "toolCall.waiting": "Waiting for you",
  "toolCall.running": "Running",
  "toolCall.done": "Done",
  "toolCall.failed": "Failed",
  "toolCall.denied": "Denied",
  "toolCall.canceled": "Canceled",
} as const satisfies MessageGroup;

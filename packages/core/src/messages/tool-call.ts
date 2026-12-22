import type { MessageGroup } from "../translate.ts";

export const toolCallMessages = {
  "toolCall.input-streaming": "Preparing",
  "toolCall.awaiting-approval": "Needs approval",
  "toolCall.running": "Running",
  "toolCall.succeeded": "Done",
  "toolCall.failed": "Failed",
  "toolCall.denied": "Denied",
} as const satisfies MessageGroup;

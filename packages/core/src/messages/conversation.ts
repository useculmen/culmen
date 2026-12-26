import type { MessageGroup } from "../translate.ts";

export const conversationMessages = {
  "conversation.jump": "Jump to latest",
  "conversation.quote": "Quote",
  "conversation.code": "Code",
  "conversation.more": { one: "{count} more word.", other: "{count} more words." },
} as const satisfies MessageGroup;

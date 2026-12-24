import type { MessageGroup } from "../translate.ts";

export const messageMessages = {
  "message.sending": "Sending",
  "message.failed": "Not sent",
  "message.retry": "Try again",
  "message.edited": "Edited",
  "message.replies": { one: "{count} reply", other: "{count} replies" },
} as const satisfies MessageGroup;

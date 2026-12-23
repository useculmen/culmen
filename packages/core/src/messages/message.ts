import type { MessageGroup } from "../translate.ts";

export const messageMessages = {
  "message.edited": "Edited",
  "message.replies": { one: "{count} reply", other: "{count} replies" },
} as const satisfies MessageGroup;

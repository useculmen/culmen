import type { MessageGroup } from "../translate.ts";

export const messageActionsMessages = {
  "messageActions.copy": "Copy",
  "messageActions.copied": "Copied",
  "messageActions.retry": "Retry",
  "messageActions.like": "Helpful",
  "messageActions.dislike": "Not helpful",
} as const satisfies MessageGroup;

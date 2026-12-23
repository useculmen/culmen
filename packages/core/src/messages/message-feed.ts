import type { MessageGroup } from "../translate.ts";

export const messageFeedMessages = {
  "messageFeed.jump": "Jump to latest",
  "messageFeed.unread": "New",
  "messageFeed.newMessages": { one: "{count} new message", other: "{count} new messages" },
  "messageFeed.loading": "Loading earlier messages",
} as const satisfies MessageGroup;

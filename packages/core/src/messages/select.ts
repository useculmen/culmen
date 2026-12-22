import type { MessageGroup } from "../translate.ts";

export const selectMessages = {
  "select.clear": "Clear",
  "select.empty": "No matches",
  "select.more": { one: "{count} more", other: "{count} more" },
  "select.search": "Search",
} as const satisfies MessageGroup;

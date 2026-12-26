import type { MessageGroup } from "../translate.ts";

export const treeSelectMessages = {
  "treeSelect.clear": "Clear",
  "treeSelect.empty": "No choices",
  "treeSelect.more": { one: "{count} more", other: "{count} more" },
} as const satisfies MessageGroup;

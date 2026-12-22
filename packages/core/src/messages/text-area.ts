import type { MessageGroup } from "../translate.ts";

export const textAreaMessages = {
  "textArea.left": { one: "{count} character left", other: "{count} characters left" },
  "textArea.over": { one: "{count} character too many", other: "{count} characters too many" },
} as const satisfies MessageGroup;

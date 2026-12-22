import type { MessageGroup } from "../translate.ts";

export const responseCompareMessages = {
  "responseCompare.switch": "Response to show",
  "responseCompare.use": "Use this response",
  "responseCompare.used": "In use",
  "responseCompare.useNamed": "{action}: {name}",
} as const satisfies MessageGroup;

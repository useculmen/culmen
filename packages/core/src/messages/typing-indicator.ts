import type { MessageGroup } from "../translate.ts";

export const typingIndicatorMessages = {
  "typingIndicator.one": "{names} is typing",
  "typingIndicator.some": "{names} are typing",
  "typingIndicator.several": "Several people are typing",
} as const satisfies MessageGroup;

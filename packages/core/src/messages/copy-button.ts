import type { MessageGroup } from "../translate.ts";

export const copyButtonMessages = {
  "copyButton.copy": "Copy",
  "copyButton.copied": "Copied",
  "copyButton.failed": "Not copied",
} as const satisfies MessageGroup;

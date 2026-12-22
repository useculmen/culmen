import type { MessageGroup } from "../translate.ts";

export const codeBlockMessages = {
  "codeBlock.copy": "Copy",
  "codeBlock.copied": "Copied",
  "codeBlock.showAll": { one: "Show {count} line", other: "Show all {count} lines" },
  "codeBlock.showLess": "Show fewer lines",
} as const satisfies MessageGroup;

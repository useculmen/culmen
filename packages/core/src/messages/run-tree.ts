import type { MessageGroup } from "../translate.ts";

export const runTreeMessages = {
  "runTree.label": "Runs",
  "runTree.waiting": { other: "{count} to answer" },
} as const satisfies MessageGroup;

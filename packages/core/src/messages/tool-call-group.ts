import type { MessageGroup } from "../translate.ts";

export const toolCallGroupMessages = {
  "toolCallGroup.steps": { one: "{count} step", other: "{count} steps" },
  "toolCallGroup.preparing": "Preparing {tool}",
  "toolCallGroup.running": "Running {tool}",
  "toolCallGroup.runningMore": { other: "Running {tool} and {count} more" },
  "toolCallGroup.waiting": { other: "{count} waiting for you" },
  "toolCallGroup.failed": { other: "{count} failed" },
  "toolCallGroup.denied": { other: "{count} denied" },
  "toolCallGroup.canceled": { other: "{count} canceled" },
} as const satisfies MessageGroup;

import type { MessageGroup } from "../translate.ts";

export const reasoningMessages = {
  "reasoning.active": "Reasoning",
  "reasoning.underOneSecond": "Reasoned for less than a second",
  "reasoning.seconds": {
    one: "Reasoned for {count} second",
    other: "Reasoned for {count} seconds",
  },
} as const satisfies MessageGroup;

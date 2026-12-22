import type { MessageGroup } from "../translate.ts";

export const usageBudgetMessages = {
  "usageBudget.used": "{used} of {limit}",
  "usageBudget.left": "{amount} left",
  "usageBudget.over": "{amount} over",
  "usageBudget.unknown": "Unknown",
  "usageBudget.reading": "{amounts}, {rest}",
} as const satisfies MessageGroup;

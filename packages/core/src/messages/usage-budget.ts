import type { MessageGroup } from "../translate.ts";

export const usageBudgetMessages = {
  "usageBudget.used": "{used} of {limit}",
  "usageBudget.left": "{amount} left",
  "usageBudget.over": "{amount} over",
  "usageBudget.reading": "{amounts}, {rest}",
} as const satisfies MessageGroup;

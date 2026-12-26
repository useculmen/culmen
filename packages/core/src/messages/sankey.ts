import type { MessageGroup } from "../translate.ts";

export const sankeyMessages = {
  "sankey.summary": "Flow diagram. The largest: {largest}.",
  "sankey.empty": "Flow diagram with no flows.",
  "sankey.flow": "{source} to {target}",
  "sankey.total": "{name} in total",
} as const satisfies MessageGroup;

import type { MessageGroup } from "../translate.ts";

export const sourcesMessages = {
  "sources.summary": { one: "Used {count} source", other: "Used {count} sources" },
  "sources.match": "{percent} match",
} as const satisfies MessageGroup;

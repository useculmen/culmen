import type { MessageGroup } from "../translate.ts";

export const sourcesMessages = {
  "sources.summary": { one: "Used {count} source", other: "Used {count} sources" },
} as const satisfies MessageGroup;

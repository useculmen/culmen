import type { MessageGroup } from "../translate.ts";

export const jsonViewMessages = {
  "jsonView.copy": "Copy JSON",
  "jsonView.keys": { one: "{count} key", other: "{count} keys" },
  "jsonView.items": { one: "{count} item", other: "{count} items" },
  "jsonView.rest": { one: "{count} more is not shown", other: "{count} more are not shown" },
  "jsonView.cut": { one: "{count} more character", other: "{count} more characters" },
} as const satisfies MessageGroup;

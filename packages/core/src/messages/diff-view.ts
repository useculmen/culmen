import type { MessageGroup } from "../translate.ts";

export const diffViewMessages = {
  "diffView.unchanged": {
    one: "{count} unchanged line, {start}",
    other: "{count} unchanged lines, {start} to {end}",
  },
} as const satisfies MessageGroup;

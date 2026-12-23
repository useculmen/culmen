import type { MessageGroup } from "../translate.ts";

export const ratingMessages = {
  "rating.star": { one: "{count} star", other: "{count} stars" },
  "rating.score": "{value} out of {max} stars",
} as const satisfies MessageGroup;

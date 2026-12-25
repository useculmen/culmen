import type { MessageGroup } from "../translate.ts";

export const loadStateMessages = {
  "loadState.loading": "Loading {name}",
  "loadState.updating": "Updating",
  "loadState.failed": "{name} did not load",
  "loadState.stale": "{name} may be out of date",
  "loadState.loadedAt": "Last loaded {time}",
  "loadState.noMatch": "Nothing matches",
  "loadState.retry": "Try again",
  "loadState.clear": "Clear",
} as const satisfies MessageGroup;

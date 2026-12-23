import type { MessageGroup } from "../translate.ts";

export const autocompleteMessages = {
  "autocomplete.empty": "No suggestions",
  "autocomplete.loading": "Searching",
  "autocomplete.error": "The search failed. Type again to retry.",
} as const satisfies MessageGroup;

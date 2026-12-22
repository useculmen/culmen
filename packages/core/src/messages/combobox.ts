import type { MessageGroup } from "../translate.ts";

export const comboboxMessages = {
  "combobox.empty": "No matches",
  "combobox.trigger": "Show options",
  "combobox.loading": "Searching",
  "combobox.error": "The search failed. Type again to retry.",
  "combobox.remove": "Remove {label}",
  "combobox.create": "Create “{text}”",
  "combobox.creating": "Creating “{text}”",
  "combobox.createError": "Could not create “{text}”. Try again.",
} as const satisfies MessageGroup;

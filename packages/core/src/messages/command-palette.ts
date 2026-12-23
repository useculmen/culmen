import type { MessageGroup } from "../translate.ts";

export const commandPaletteMessages = {
  "commandPalette.label": "Command palette",
  "commandPalette.placeholder": "Search commands",
  "commandPalette.empty": "No results",
  "commandPalette.loading": "Searching",
  "commandPalette.error": "The search failed. Type again to retry.",
} as const satisfies MessageGroup;

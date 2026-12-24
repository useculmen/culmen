import type { MessageGroup } from "../translate.ts";

export const commandPaletteMessages = {
  "commandPalette.label": "Command palette",
  "commandPalette.placeholder": "Search commands",
  "commandPalette.empty": "No results",
  "commandPalette.loading": "Searching",
  "commandPalette.ask": "Ask for: {words}",
  "commandPalette.asking": "Finding the right action",
  "commandPalette.found": "Choose it to go ahead.",
  "commandPalette.unknown": "No action fits these words. Try other words.",
  "commandPalette.error": "The search failed. Type again to retry.",
} as const satisfies MessageGroup;

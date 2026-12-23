import type { MessageGroup } from "../translate.ts";

export const emojiPickerMessages = {
  "emojiPicker.label": "Add an emoji",
  "emojiPicker.search": "Search emoji",
  "emojiPicker.groups": "Emoji groups",
  "emojiPicker.recent": "Used recently",
  "emojiPicker.custom": "Made for this app",
  "emojiPicker.found": "Matches",
  "emojiPicker.empty": "No emoji matches",
  "emojiPicker.tone": "Skin tone",
  "emojiPicker.tone0": "No skin tone",
  "emojiPicker.tone1": "Light skin tone",
  "emojiPicker.tone2": "Medium light skin tone",
  "emojiPicker.tone3": "Medium skin tone",
  "emojiPicker.tone4": "Medium dark skin tone",
  "emojiPicker.tone5": "Dark skin tone",
} as const satisfies MessageGroup;

import type { MessageGroup } from "../translate.ts";

export const reorderListMessages = {
  "reorderList.hint": "Alt with the up or down arrow moves the item. Enter opens a menu.",
  "reorderList.handle": "Move {item}",
  "reorderList.moveUp": "Move up",
  "reorderList.moveDown": "Move down",
  "reorderList.moveToTop": "Move to top",
  "reorderList.moveToBottom": "Move to bottom",
  "reorderList.grab": "Picked up {item}, position {position} of {total}.",
  "reorderList.move": "{item}, position {position} of {total}.",
  "reorderList.drop": "{item} is now {position} of {total}.",
  "reorderList.cancel": "{item} stays at {position} of {total}.",
  "reorderList.unchanged": "{item} can't go further that way.",
} as const satisfies MessageGroup;

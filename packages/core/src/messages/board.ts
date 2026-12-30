import type { MessageGroup } from "../translate.ts";

export const boardMessages = {
  "board.hint":
    "Press Space to pick up the card, the arrow keys to move it, Space to drop it and Escape to put it back.",
  "board.count": { one: "{count} card", other: "{count} cards" },
  "board.limit": "{count} of {limit}",
  "board.over": "{count} of {limit}, over the limit",
  "board.empty": "No cards",
  "board.here": "Also here: {names}",
  "board.actions": "Move {card}",
  "board.moveTo": "Move to {column}",
  "board.moveUp": "Move up",
  "board.moveDown": "Move down",
  "board.nowhere": "Nowhere to move this card",
  "board.grab": "Picked up {card}, {column}, position {position} of {total}.",
  "board.move": "{card}, {column}, position {position} of {total}.",
  "board.drop": "Dropped {card} in {column}, position {position} of {total}.",
  "board.cancel": "Put {card} back in {column}, position {position} of {total}.",
} as const satisfies MessageGroup;

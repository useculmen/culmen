import type { MessageGroup } from "../translate.ts";

export const fieldListMessages = {
  "fieldList.actions": "Change {row}",
  "fieldList.moveUp": "Move up",
  "fieldList.moveDown": "Move down",
  "fieldList.remove": "Remove",
  "fieldList.added": "{row} added",
  "fieldList.removed": "{row} removed",
  "fieldList.moved": "{row} moved to {place} of {count}",
} as const satisfies MessageGroup;

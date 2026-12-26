import type { MessageGroup } from "../translate.ts";

export const treeMessages = {
  "tree.menu": "Move {item}",
  "tree.moveUp": "Move up",
  "tree.moveDown": "Move down",
  "tree.moveInto": "Move into {branch}",
  "tree.moveOutOf": "Move out of {branch}",
  "tree.moved": "{item} is now {position} of {total}.",
  "tree.movedInto": "{item} is now {position} of {total} in {branch}.",
  "tree.unchanged": "{item} can't go further that way.",
  "tree.refused": "{item} stays where it was.",
} as const satisfies MessageGroup;

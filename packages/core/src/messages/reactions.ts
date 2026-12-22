import type { MessageGroup } from "../translate.ts";

export const reactionsMessages = {
  "reactions.label": "Reactions",
  "reactions.add": "Add a reaction",
  "reactions.choose": "Choose a reaction",
  "reactions.reaction": "{name}, {count}: {people}",
  "reactions.count": "{name}, {count}",
  "reactions.hint": "{name}: {people}",
  "reactions.you": "You",
  "reactions.more": "{count} more",
  "reactions.ok": "OK",
  "reactions.no": "No",
  "reactions.thanks": "Thanks",
  "reactions.question": "Question",
  "reactions.seen": "Seen",
  "reactions.working": "In progress",
  "reactions.done": "Done",
} as const satisfies MessageGroup;

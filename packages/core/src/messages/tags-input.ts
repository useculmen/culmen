import type { MessageGroup } from "../translate.ts";

export const tagsInputMessages = {
  "tagsInput.remove": "Remove {tag}",
  "tagsInput.added": "Added {tag}",
  "tagsInput.removed": "Removed {tag}",
  "tagsInput.repeated": "{tag} is already in the list",
  "tagsInput.full": { one: "Only {count} tag fits", other: "Only {count} tags fit" },
} as const satisfies MessageGroup;

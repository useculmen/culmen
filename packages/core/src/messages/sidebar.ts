import type { MessageGroup } from "../translate.ts";

export const sidebarMessages = {
  "sidebar.label": "Main",
  "sidebar.trigger": "Sidebar",
  "sidebar.unread": "Unread",
  "sidebar.moveSection": "Move {section}",
  "sidebar.moveUp": "Move up",
  "sidebar.moveDown": "Move down",
  "sidebar.grab": "Picked up {section}, position {position} of {total}.",
  "sidebar.move": "{section}, position {position} of {total}.",
  "sidebar.drop": "Dropped {section}, position {position} of {total}.",
  "sidebar.cancel": "Put {section} back, position {position} of {total}.",
  "sidebar.unchanged": "{section} can't go further that way.",
} as const satisfies MessageGroup;

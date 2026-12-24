import type { MessageGroup } from "../translate.ts";

export const chatWidgetMessages = {
  "chatWidget.unread": {
    one: "{label}, {count} unread message",
    other: "{label}, {count} unread messages",
  },
  "chatWidget.dismiss": "Dismiss",
  "chatWidget.back": "Back",
  "chatWidget.actions": "Actions",
  "chatWidget.more": "More actions",
  "chatWidget.expand": "Expand",
  "chatWidget.dock": "Dock to the side",
  "chatWidget.toCorner": "Move to the corner",
  "chatWidget.minimize": "Minimize",
} as const satisfies MessageGroup;

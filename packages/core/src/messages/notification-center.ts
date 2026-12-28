import type { MessageGroup } from "../translate.ts";

export const notificationCenterMessages = {
  "notificationCenter.title": "Notifications",
  "notificationCenter.trigger": {
    one: "{title}: {count} unread",
    other: "{title}: {count} unread",
  },
  "notificationCenter.empty": "No notifications yet.",
  "notificationCenter.unread": "Unread",
  "notificationCenter.read": "Mark as read",
  "notificationCenter.keepUnread": "Mark as unread",
  "notificationCenter.about": "{action}: {title}",
  "notificationCenter.readAll": "Mark all as read",
  "notificationCenter.settings": "Notification settings",
  "notificationCenter.showNew": { other: "Show {count} new" },
  "notificationCenter.earlier": "Show earlier notifications",
  "notificationCenter.arrived": {
    one: "{count} new notification",
    other: "{count} new notifications",
  },
  "notificationCenter.allRead": "Marked as read",
  "notificationCenter.notSaved": "This was not saved. Try again.",
} as const satisfies MessageGroup;

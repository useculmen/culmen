import type { MessageGroup } from "../translate.ts";

export const schedulerMessages = {
  "scheduler.hint":
    "Press Enter to open the event. Press Space to pick it up, the arrow keys to move it, Shift with an arrow key to change when it ends, Space to drop it and Escape to put it back.",
  "scheduler.today": "Today",
  "scheduler.previous": "Previous",
  "scheduler.next": "Next",
  "scheduler.view": "View",
  "scheduler.day": "Day",
  "scheduler.week": "Week",
  "scheduler.month": "Month",
  "scheduler.allDay": "All day",
  "scheduler.events": "Events",
  "scheduler.more": { one: "{count} more", other: "{count} more" },
  "scheduler.moreOn": { one: "{count} more on {date}", other: "{count} more on {date}" },
  "scheduler.grab": "Picked up {event}, {when}.",
  "scheduler.move": "{when}.",
  "scheduler.drop": "{event}, {when}.",
  "scheduler.cancel": "Put {event} back, {when}.",
  "scheduler.sameLength": "The length of {event} cannot change here.",
  "scheduler.startDate": "Start date",
  "scheduler.startTime": "Start time",
  "scheduler.endDate": "End date",
  "scheduler.endTime": "End time",
  "scheduler.save": "Save",
  "scheduler.order": "The end has to be after the start.",
  "scheduler.refused": "The event cannot move to these times.",
} as const satisfies MessageGroup;

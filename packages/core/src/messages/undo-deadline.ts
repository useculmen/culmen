import type { MessageGroup } from "../translate.ts";

export const undoDeadlineMessages = {
  "undoDeadline.undo": "Undo",
  "undoDeadline.extend": "More time",
  "undoDeadline.possible": "Can be undone",
  "undoDeadline.all": "All {count} can be undone",
  "undoDeadline.some": "{open} of {count} can still be undone",
  "undoDeadline.part": "{done} of {count} undone",
  "undoDeadline.until": "Until {time}",
  "undoDeadline.minutes": { one: "{count} minute left", other: "{count} minutes left" },
  "undoDeadline.seconds": { one: "{count} second left", other: "{count} seconds left" },
  "undoDeadline.lastMinute": "Less than a minute left",
  "undoDeadline.closed": "Too late to undo since {time}",
  "undoDeadline.running": "Undoing",
  "undoDeadline.done": "Undone",
  "undoDeadline.failed": "Not undone",
  "undoDeadline.impossible": "Cannot be undone",
} as const satisfies MessageGroup;

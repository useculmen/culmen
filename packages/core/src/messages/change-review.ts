import type { MessageGroup } from "../translate.ts";

export const changeReviewMessages = {
  "changeReview.waiting": { one: "{count} change to review", other: "{count} changes to review" },
  "changeReview.done": "Nothing left to review",
  "changeReview.keep": "Keep",
  "changeReview.undo": "Undo",
  "changeReview.keepAll": "Keep all",
  "changeReview.undoAll": "Undo all",
  "changeReview.action": "{action}: {label}",
  "changeReview.kept": "Kept",
  "changeReview.undone": "Undone",
  "changeReview.replaced": "A newer value replaced this one",
  "changeReview.conflict": "The value is now {value}",
  "changeReview.problem": "{label}: {problem}.",
  "changeReview.empty": "Empty",
  "changeReview.on": "On",
  "changeReview.off": "Off",
} as const satisfies MessageGroup;

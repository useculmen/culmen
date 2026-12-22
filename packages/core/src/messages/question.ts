import type { MessageGroup } from "../translate.ts";

export const questionMessages = {
  "question.submit": "Submit",
  "question.skip": "Skip",
  "question.other": "Other",
  "question.otherAnswer": "Your answer",
  "question.note": "Add a note",
} as const satisfies MessageGroup;

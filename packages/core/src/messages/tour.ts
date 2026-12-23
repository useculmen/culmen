import type { MessageGroup } from "../translate.ts";

export const tourMessages = {
  "tour.count": "{step} of {total}",
  "tour.skip": "Skip",
  "tour.back": "Back",
  "tour.next": "Next",
  "tour.done": "Done",
} as const satisfies MessageGroup;

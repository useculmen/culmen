import type { MessageGroup } from "../translate.ts";

export const markdownMessages = {
  "markdown.taskDone": "Done",
  "markdown.taskNotDone": "Not done",
} as const satisfies MessageGroup;

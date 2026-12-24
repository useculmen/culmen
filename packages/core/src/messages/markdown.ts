import type { MessageGroup } from "../translate.ts";

export const markdownMessages = {
  "markdown.taskDone": "Done",
  "markdown.taskNotDone": "Not done",
  "markdown.diagram": "Diagram",
  "markdown.diagramSource": "Diagram source",
} as const satisfies MessageGroup;

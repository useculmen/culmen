import type { MessageGroup } from "../translate.ts";

export const codeFieldMessages = {
  "codeField.suggestions": "Suggestions",
  "codeField.suggestionCount": { one: "{count} suggestion", other: "{count} suggestions" },
  "codeField.problems": "Problems",
  "codeField.problemCount": { one: "{count} problem", other: "{count} problems" },
  "codeField.noProblems": "No problems",
  "codeField.error": "Error on line {line}",
  "codeField.warning": "Warning on line {line}",
  "codeField.tabHint": "Tab indents. To leave the field, press Escape and then Tab.",
} as const satisfies MessageGroup;

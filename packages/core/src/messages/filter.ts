import type { MessageGroup } from "../translate.ts";

export const filterMessages = {
  "filter.is": "is",
  "filter.is-not": "is not",
  "filter.contains": "contains",
  "filter.not-contains": "does not contain",
  "filter.at-least": "is at least",
  "filter.at-most": "is at most",
  "filter.date-at-least": "is on or after",
  "filter.date-at-most": "is on or before",
  "filter.between": "is between",
  "filter.empty": "is empty",
  "filter.not-empty": "is not empty",
  "filter.range": "{low} and {high}",
  "filter.anyOf": "any of {count}",
  "filter.clause": "{field} {operator} {values}",
} as const satisfies MessageGroup;

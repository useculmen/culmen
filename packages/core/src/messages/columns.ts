import type { MessageGroup } from "../translate.ts";

export const columnsMessages = {
  "columns.options": "Column options",
  "columns.optionsFor": "Column options, {column}",
  "columns.moveBefore": "Move left",
  "columns.moveAfter": "Move right",
  "columns.narrower": "Make narrower",
  "columns.wider": "Make wider",
  "columns.resetWidth": "Reset width",
  "columns.moved": "{column} moved to column {position} of {total}",
  "columns.madeNarrower": "{column} is narrower",
  "columns.madeWider": "{column} is wider",
  "columns.narrowest": "{column} is as narrow as it can be",
  "columns.widest": "{column} is as wide as it can be",
  "columns.widthReset": "{column} has its first width again",
} as const satisfies MessageGroup;

import type { MessageGroup } from "../translate.ts";

export const dateTimeFieldMessages = {
  "dateTimeField.date": "Date",
  "dateTimeField.time": "Time",
  "dateTimeField.clear": "Clear",
  "dateTimeField.noDate": "Enter a date too.",
  "dateTimeField.noTime": "Enter a time too.",
  "dateTimeField.skipped":
    "The clocks go forward on this day and skip this time. Enter another time.",
  "dateTimeField.tooEarly": "Choose {limit} or later.",
  "dateTimeField.tooLate": "Choose {limit} or earlier.",
  "dateTimeField.first":
    "The clocks go back on this day, so this time comes twice. This is the first one.",
  "dateTimeField.second":
    "The clocks go back on this day, so this time comes twice. This is the second one.",
  "dateTimeField.useFirst": "Use the first",
  "dateTimeField.useSecond": "Use the second",
} as const satisfies MessageGroup;

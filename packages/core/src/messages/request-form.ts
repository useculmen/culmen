import type { MessageGroup } from "../translate.ts";

export const requestFormMessages = {
  "requestForm.submit": "Submit",
  "requestForm.skip": "Skip",
  "requestForm.choose": "Choose an answer",
  "requestForm.none": "No answer",
  "requestForm.problem.missing": "Enter an answer",
  "requestForm.problem.choose": "Choose an answer",
  "requestForm.problem.email": "Enter an email address, like name@example.com",
  "requestForm.problem.url": "Enter a full address, like https://example.com",
  "requestForm.problem.date": "Enter a date",
  "requestForm.problem.date-time": "Enter a date and a time",
  "requestForm.problem.number": "Enter a number",
  "requestForm.problem.integer": "Enter a whole number",
  "requestForm.problem.pattern": "Enter the answer in the format asked for",
  "requestForm.problem.tooSmall": { other: "Enter {count} or more" },
  "requestForm.problem.tooLarge": { other: "Enter {count} or less" },
  "requestForm.problem.tooShort": {
    one: "Enter at least {count} character",
    other: "Enter at least {count} characters",
  },
  "requestForm.problem.tooLong": {
    one: "Enter at most {count} character",
    other: "Enter at most {count} characters",
  },
  "requestForm.problem.tooFew": {
    one: "Choose at least {count} answer",
    other: "Choose at least {count} answers",
  },
  "requestForm.problem.tooMany": {
    one: "Choose at most {count} answer",
    other: "Choose at most {count} answers",
  },
} as const satisfies MessageGroup;

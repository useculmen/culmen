import type { MessageGroup } from "../translate.ts";

export const periodPickerMessages = {
  "periodPicker.chooseMonth": "Choose month",
  "periodPicker.chooseQuarter": "Choose quarter",
  "periodPicker.chooseYear": "Choose year",
  "periodPicker.quarter": "Q{quarter}",
  "periodPicker.previousYear": "Previous year",
  "periodPicker.nextYear": "Next year",
  "periodPicker.previousYears": "Previous years",
  "periodPicker.nextYears": "Next years",
  "periodPicker.notMonth": "Enter a month, such as {example}.",
  "periodPicker.notQuarter": "Enter a quarter, such as {example}.",
  "periodPicker.notYear": "Enter a year, such as {example}.",
  "periodPicker.early": "Enter {min} or later.",
  "periodPicker.late": "Enter {max} or earlier.",
  "periodPicker.confirm": "Press Enter to use {value}.",
} as const satisfies MessageGroup;

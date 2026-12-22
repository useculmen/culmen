import type { MessageGroup } from "../translate.ts";

export const dataGridMessages = {
  "dataGrid.at": "{column}, row {row}: {message}",
  "dataGrid.conflict": "This changed to {value} in the meantime.",
  "dataGrid.conflictEmpty": "This was cleared in the meantime.",
  "dataGrid.discard": "Discard my change",
  "dataGrid.dropped": "{column}: {text} was not saved. {message}",
  "dataGrid.empty": "No results.",
  "dataGrid.invalid": "This value does not fit here.",
  "dataGrid.invalidDate": "Enter a full date.",
  "dataGrid.invalidNumber": "Enter a number.",
  "dataGrid.keepMine": "Keep mine",
  "dataGrid.loadFailed": "The rows could not be loaded.",
  "dataGrid.outOfView": "{column}, in a row out of view: {message}",
  "dataGrid.sortRemoved": "Sort removed",
  "dataGrid.sortedAscending": "Sorted by {column}, ascending",
  "dataGrid.sortedDescending": "Sorted by {column}, descending",
  "dataGrid.takeTheirs": "Take theirs",
  "dataGrid.tryAgain": "Try again",
  "dataGrid.unsaved": "This change is not saved yet.",
} as const satisfies MessageGroup;

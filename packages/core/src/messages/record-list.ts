import type { MessageGroup } from "../translate.ts";

export const recordListMessages = {
  "recordList.actionDone": "{action} finished. Rows: {count}",
  "recordList.actionFailed": "{action} failed. Rows not changed: {count}",
  "recordList.actionStopped": "{action} canceled after {done} of {total}",
  "recordList.cancel": "Cancel",
  "recordList.clearSearch": "Clear search",
  "recordList.columns": "Columns",
  "recordList.failure": "{row}: {message}",
  "recordList.groupBy": "Group by {column}",
  "recordList.groups": "Groups",
  "recordList.inView": "{list}, {view}",
  "recordList.noGroup": "No groups",
  "recordList.noMatch": "Nothing matches",
  "recordList.progress": "{done} of {total}",
  "recordList.resetView": "Reset view",
  "recordList.rowFailed": "This row could not be changed.",
  "recordList.saveView": "Save view",
  "recordList.search": "Search",
  "recordList.searchedFor": "Search: {query}",
  "recordList.viewChanged": "View changed",
  "recordList.views": "Views",
} as const satisfies MessageGroup;

import type { MessageGroup } from "../translate.ts";

export const exportMessages = {
  "export.allRows": "All rows",
  "export.cancel": "Cancel export",
  "export.canceled": "Export canceled",
  "export.csv": "CSV",
  "export.cut": "Cells with text cut to the length Excel allows: {count}",
  "export.dismiss": "Dismiss",
  "export.done": "Export finished. Rows: {count}",
  "export.export": "Export",
  "export.failed": "The rows could not be exported.",
  "export.moreThanLimit":
    "There are more than {limit} rows, which is the most an export can hold. Filter the rows, then export again.",
  "export.progress": "{done} of {total} rows",
  "export.retry": "Try again",
  "export.rowsRead": "Rows read: {count}",
  "export.running": "Exporting rows",
  "export.selectedRows": "Selected rows ({count})",
  "export.tooMany":
    "There are {count} rows, and an export can hold {limit}. Filter the rows, then export again.",
  "export.xlsx": "Excel",
} as const satisfies MessageGroup;

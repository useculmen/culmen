import type { MessageGroup } from "../translate.ts";

export const dataTableMessages = {
  "dataTable.bulk": "Selected rows",
  "dataTable.clearSelection": "Clear selection",
  "dataTable.columns": "Columns",
  "dataTable.details": "Details",
  "dataTable.empty": "No results.",
  "dataTable.level": "Level {level}",
  "dataTable.loading": "Loading rows",
  "dataTable.nestedRows": "Rows under {label}",
  "dataTable.noGroup": "None",
  "dataTable.rowDetails": "Details for {label}",
  "dataTable.rowsPerPage": "Rows per page",
  "dataTable.selectAll": "Select all rows on this page",
  "dataTable.selectAllRows": "Select all {count} rows",
  "dataTable.selectRow": "Select {label}",
  "dataTable.selected": "{count} of {total} rows selected",
  "dataTable.selectedCount": "{count} selected",
  "dataTable.selectedHidden": "{count} selected, {hidden} not shown",
  "dataTable.total": "Total",
} as const satisfies MessageGroup;

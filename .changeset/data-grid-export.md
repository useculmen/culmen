---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/react": minor
---

DataGrid takes `exportFormats` and `toolbar`. With `exportFormats`, an Export button writes every row that passes the filters to a CSV or Excel file, also the rows that are not loaded yet, or only the rows of the selected range. `exportValue` on a column says what goes into the file, `exportName` names it, `exportLimit` sets the most rows, and `onExport` lets the app make the file itself. `toolbar` puts controls such as a FilterBar above the headers. `grid.exportTable` gives the same rows to `writeExport` without the component.

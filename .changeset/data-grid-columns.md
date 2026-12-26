---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/react": minor
---

DataGrid takes `columnResize` and `columnMove`. People drag the edge of a header to change the width of its column, drag the header to move it, or do both from the new Column options menu with the keyboard or by touch. `columnOrder` and `columnWidths` hold the result, each with a default and a callback, so an app can save them. Set `minWidth`, `resizable` or `movable` on a column to limit it.

`arrangeColumns` of `@culmen/core/engines/grid` now needs a `key` on each column.

---
"@culmen/core": minor
---

`createColumnarTable` in `@culmen/core/engines/columnar` filters, sorts, groups and sums ten million rows in a worker. It serves a DataGrid through `serveRows`, and a PivotTable through the new `servePivot` and `connectPivot`.

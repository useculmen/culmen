---
"@culmen/core": minor
---

`createPivot` in `@culmen/core/engines/pivot` orders the cells of a `PivotSource` into groups, subtotals and columns for a grid. It sorts groups in short slices, asks again only when the fields or filters change, and drops an answer that a newer layout has replaced.

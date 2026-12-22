---
"@culmen/core": minor
---

`@culmen/core/engines/pivot` groups rows and columns and summarizes them. `createMemoryPivot` answers from an array with a cell for each group and each total, as a sum, count, average, lowest or highest value. It works in short slices, so 100,000 rows do not hold up the page. A server can answer the same `query` with `GROUP BY ROLLUP (rows), ROLLUP (columns)`.

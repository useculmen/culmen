---
"@culmen/core": minor
---

Add `@culmen/core/engines/grid`. `RowSource` is the one way a grid asks for rows and saves edits, whether they live in memory or on a server. Each edit carries the version of the row it started from, so a newer value is reported as a conflict and never overwritten. `createMemoryRows` makes a source from an array.

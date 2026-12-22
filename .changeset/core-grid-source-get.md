---
"@culmen/core": minor
---

A `RowSource` can have `get`, which returns the rows with some ids as they are now, so a grid can refresh a changed row without asking for its page again. `createMemoryRows` has it, and it goes on with the order it found while a query keeps the same `filters` and `sorts` arrays. A saved edit then moves no row until new arrays ask for a new sort.

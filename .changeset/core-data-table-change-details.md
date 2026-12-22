---
"@culmen/core": minor
---

`createDataTable` passes `ChangeDetails` as the second argument of its callbacks, and a refused change leaves the table as it was. `change(details, run)` gives the changes that `run` makes their details. `onPaginationChange` replaces `onPageChange` and `onPageSizeChange`, so one change of the page and its size is accepted or refused as a whole.

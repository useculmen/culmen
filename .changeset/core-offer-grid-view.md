---
"@culmen/core": minor
---

`offerGrid` takes `filtersOf`, which gives the filters in effect for a view, and `changeView`, which applies a sort or a filter to a view. With `recordFilters` and `changeRecordView`, an agent reads and counts only the rows that the search of a RecordList leaves, gets the query with them, and starts at page 1 after a change.

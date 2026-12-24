---
"@culmen/core": patch
"@culmen/solid": patch
---

DataTable stays on its page when new data still has most of the rows on it, so a live list no longer sends a person back to the first page. This needs `getRowId`.

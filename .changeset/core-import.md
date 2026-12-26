---
"@culmen/core": minor
---

Add `@culmen/core/engines/import`, the logic of a data import without a framework: it reads CSV and TSV files in slices, matches columns to fields, finds the problems in each row, never guesses an unclear date or number, and sends the rows in batches that are never sent again once the app took them. `separatorOf` is now exported.

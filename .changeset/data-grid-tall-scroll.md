---
"@culmen/core": minor
"@culmen/solid": minor
"@culmen/react": minor
---

DataGrid scrolls to every row of a source with more than about 200,000 rows. Browsers cut an element at a few million pixels, so rows past about 930,000 could not be reached in Chromium.

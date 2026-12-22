---
"@culmen/core": minor
---

Add unsaved cell edits to `@culmen/core/engines/grid`: a layer over the data that follows each edit through saving, a conflict or a rejection. A row has one version, and every cell saved in one commit gets the version the row ends on.

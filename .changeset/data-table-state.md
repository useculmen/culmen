---
"@culmen/core": minor
"@culmen/solid": minor
---

DataTable takes `sort`, `page`, `pageSize` and `selection` to control its view state, so an application can keep it in a link, and `defaultPage` and `defaultSelection` to set where it starts. The DataTable spec lists this state, and `createDataTable` returns `control` and `update` in place of `updateDataTable` and `dispose`.

---
"@culmen/core": minor
---

Add `@culmen/core/engines/together`, the contract for things that several people and agents edit at once: a text, a list of records, and who else is there. `@culmen/core/adapters/yjs` fills it from a [Yjs](https://yjs.dev) document that your app keeps, saves and sends. `yjsText` has an Undo that takes back only a person's own changes and keeps a caret beside its words, `yjsRecords` merges changes to one record field by field, and `yjsPeople` tells where the others are. Give a new record its empty texts as `""`, so that two people who fill one in both keep their words. Install `yjs` to use the adapter.

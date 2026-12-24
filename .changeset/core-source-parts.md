---
"@culmen/core": minor
"@culmen/solid": minor
---

A message can hold a `source` part, and `url` of a `Source` is optional, for a document that has no address.

**Breaking:** code that reads `url` from a part that is not text or a tool call now needs to check for `source`.

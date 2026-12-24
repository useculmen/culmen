---
"@culmen/core": minor
---

Keep a run log in step with a store on your server. `connectRunLog` opens from a snapshot, reads on after a lost connection and sends what a person decides, through `createHttpRunStore` or a `RunStore` of your own.

**Breaking:** `subscribe` now gives a list of events, and `decide` takes no id for an answer, because a request has only one.

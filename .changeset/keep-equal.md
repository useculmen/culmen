---
"@culmen/core": minor
---

`keepEqual(last, next)` returns the last value when the next one is equal, and otherwise keeps the parts that did not change. Use it to stop an equal copy of some data from drawing a page again. `keepEqualItems(last, next)` does this for a list whose items have no id, so the items that stay are kept when the first one leaves.

---
"@culmen/core": patch
---

A call that stops while its save hangs no longer holds up later changes and undo. When that save lands within a minute, the change is still listed and can be undone.

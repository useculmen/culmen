---
"@culmen/core": minor
---

`announce` reads text to screen readers through one queue for the whole page. Each message has a priority of `now`, `next` or `whenever`, a topic whose newer message replaces the one that waits, and the level of detail that it needs. `sharedAnnouncer` sets that level, repeats the last message, waits while an app holds it for other sound, and keeps a short history.

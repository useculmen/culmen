---
"@culmen/core": patch
"@culmen/react": patch
---

VirtualList forgets the measured heights of rows that left the list, so a live log no longer slows down or takes more memory as old rows go.

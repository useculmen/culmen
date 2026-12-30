---
"@culmen/core": patch
---

Rows in memory sort by the next column when two values are both `Infinity`. Before, the next column was ignored for them.

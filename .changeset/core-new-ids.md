---
"@culmen/core": patch
---

The Agent Client Protocol and AG-UI adapters go on adding events after a store refuses one. Their event ids came from the position in the log, which moves back then, so an id could repeat and later events were left out.

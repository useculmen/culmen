---
"@culmen/core": minor
---

`RowSource.commit` gets who made each edit, a person or an agent with its id, in `by` on the edit. `write` of `createStagedChanges` gets it too. `createMemoryRows` returns its rows at once, so `query` and `get` need no `await` and no signal.

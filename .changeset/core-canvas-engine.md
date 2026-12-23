---
"@culmen/core": minor
---

Add `@culmen/core/engines/canvas`: the nodes, ports and links of a flow, and what an agent can do with it. `editFlow` makes one or more edits together or says why it cannot, `addEdits` finds a place and the links for a new node, `createFlowHistory` keeps the changes to undo and redo, and `undoFlowChange` takes a change back and keeps what changed since.

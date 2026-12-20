---
"@culmen/core": minor
---

`resolveA2uiNode` takes a third argument, `pending`. When it is true, a component that is referenced but has not arrived resolves to a node with `pending: true` instead of being left out. Every `A2uiNode` now carries `pending`. The A2uiSurface spec gains `streaming`.

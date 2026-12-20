---
"@culmen/core": patch
---

`resolveA2uiNode` stops at `a2uiDepthLimit`, 64 levels, so a very deep tree from an agent no longer overflows the stack.

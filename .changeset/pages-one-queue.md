---
"@culmen/core": patch
"@culmen/mcp": patch
---

A page written from an agent's surface passes what changes in its live parts to the shared announcer, as the surface itself does, so a screen reader does not read it over an approval. The page calls `queueA2uiLive` from `@culmen/core/adapters/a2ui-page`.

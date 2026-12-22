---
"@culmen/core": minor
"@culmen/mcp": patch
---

`createA2uiCatalog` in `@culmen/core/adapters/a2ui-catalog` writes an A2UI 1.0 catalog from component specs, so an agent can be told which Culmen components it may use. `readA2uiMessage` in `@culmen/core/adapters/a2ui-messages` checks an A2UI 1.0 message and says what is wrong with it. `A2uiSurface` still renders A2UI 0.9. A spec's `data` now tells text (`content`) from places that hold other components (`component` and `components`).

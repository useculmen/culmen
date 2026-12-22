---
"@culmen/core": minor
---

`@culmen/core/engines/bridge` lets agents operate the controls on a page. `createOperator` gives each agent its own `snapshot`, `query` and `act`, credits every change to the agent that made it, and records it so a person can keep or undo it, except in password and one-time code fields. Submitting or resetting a form or pressing a danger button waits for the person's approval. With Vite, add `optimizeDeps: { exclude: ["@ui-sdk/core"] }`, so the page loads one copy of it.

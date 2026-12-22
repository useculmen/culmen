---
"@culmen/core": minor
---

Two adapters fill the run log. `createAgUiStream` and `createAgUiPort` from `@culmen/core/adapters/ag-ui-runs` read AG-UI 1.0, with subagents, interrupts, shared state, activities and token usage, and send the answers back. `createAcpClient` from `@culmen/core/adapters/acp` does the same for Agent Client Protocol 1, with child sessions, plans, permission requests, questions, context use and cost. The same run gives the same state through both, apart from usage, which the two report differently.

A tool call that names its message before the message has text no longer loses that text in `applyAgUiEvent`.

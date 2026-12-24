---
"@culmen/core": minor
---

`operator.agent().tools()` returns one list of tools that run, for the app's own agent, an outside agent or the browser's. `operator.offer` adds what the app can do as a whole, with `defineAction`, and `offerGrid` does so for a DataGrid. A person can undo each change, and a consequential action waits for one. `connectWebMcp` from `@culmen/core/adapters/webmcp` gives the list to a browser that supports WebMCP.

**Breaking:** `tools` on an operator's agent was a property and is now a function, so write `tools()`.

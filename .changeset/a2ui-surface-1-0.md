---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/mcp": patch
---

`A2uiSurface` renders A2UI 1.0, with function calls in both directions, several catalogs on one surface, `@index`, `formatString` with functions, Markdown text, live regions and component weights. It no longer renders 0.9.

To move over:

- Pass what the agent sends to `receiveA2uiMessage`, which returns the new surfaces and a `reply` to send when there is one.
- `onMessage` replaces `onAction` and gets every message for the agent. Set `agentFunctions` to let bindings and checks call the agent's functions and report their errors, which can both reveal what a person types before they submit it.
- `catalogs`, a record from catalog id to components and functions, replaces `catalog`, `functions` and `actions`. A function is now an object with `run`.
- `onDataChange` and `onMessage` pass `ChangeDetails`, and an edit can be refused.
- In core, `resolveA2uiSurface` replaces `resolveA2uiNode`, and `runA2uiAction` replaces `createA2uiAction` and `runA2uiLocalAction`.
- An action that an agent or the app presses no longer runs a function with `requiresUserActivation`, such as `openUrl`.

---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

ToolCall has the status `canceled`. When a person stops a run, the Agent Client Protocol, AG-UI and chat adapters give it to every call that had not finished, so none of them seems to run on. Code that handles every `ToolCallStatus` now needs a case for it.

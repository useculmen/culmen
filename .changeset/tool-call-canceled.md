---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

ToolCall has the status `canceled`. When a person stops a run, the Agent Client Protocol, AG-UI and chat adapters give it to every call that had not finished, so none of them seems to run on. The status stays after the next prompt, until the source sends a real result. `fromPiState` gives it to a call that Pi aborted. A stored AG-UI or TanStack call without a result shows as failed once the person has gone on, as it does with the AI SDK. Code that handles every `ToolCallStatus` now needs a case for it.

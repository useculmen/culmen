---
"@culmen/solid": minor
---

Plan, ToolCall and AgentStatus show an Icon for each state beside the state in text: a spinner while a step runs, a check when done, an alert on failure, a pending ring while waiting, a blocked sign when denied, a pause sign when paused, and a circle or dashed circle when not started or skipped. They need an `IconProvider` like any Icon.

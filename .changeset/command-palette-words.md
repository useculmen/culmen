---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

CommandPalette takes a `model` that turns words into the actions an app offers with `operator.offer`. The answer is checked, the last row says what will happen, and nothing runs until the person chooses it. Each tool from `operator.agent().tools()` that an app offers now has `offered`, with its summary and a check for its inputs.

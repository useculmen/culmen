---
"@culmen/core": minor
"@culmen/solid": minor
---

Reasoning, ToolCall and Sources take `open`, `defaultOpen` and `onOpenChange`, so an application can own whether they are expanded. A controlled `open` returns to its value after the user toggles it, until the application changes it. Their specs list the controllable state.

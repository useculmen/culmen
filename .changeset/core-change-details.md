---
"@culmen/core": minor
---

Add `ChangeDetails`, which says why a value changed (`reason`), how it was changed (`source`), which agent changed it (`agentId`) and lets the app refuse it (`cancel`). `createChange` makes one, `changeAs` credits the changes Culmen components report while a function runs to one agent, and `changedBy` reduces the source to `"person"`, `"agent"` or `"app"`.

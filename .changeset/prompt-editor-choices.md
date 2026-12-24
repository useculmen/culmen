---
"@culmen/core": minor
"@culmen/solid": minor
---

PromptEditor passes `onSubmit`, `onQueue` and `onSteer` a third argument with the `attachments`, the active `tools` and the chosen `model`, so a message that waits keeps them. It passes only tools and a model that it still offers, and shows the first model when the chosen one is gone.

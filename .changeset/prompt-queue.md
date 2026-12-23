---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

PromptInput and PromptEditor take the next message while a response streams: `onQueue` receives it, `queue` lists the messages that wait and `onRemoveQueued` takes one back.

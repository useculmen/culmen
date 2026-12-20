---
"@culmen/solid": patch
---

Components read each element prop once: the `description` and `error` of every field, `start` and `end` of `InputGroup`, the body of `ToolCall`, and the `label`, `icon` and `badge` of `Sidebar` parts. Passing an element now builds it once instead of up to three times, and a server-rendered page hydrates it without hydration key misses.

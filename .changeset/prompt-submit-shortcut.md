---
"@culmen/core": minor
"@culmen/react": minor
"@culmen/solid": minor
"@culmen/css": patch
"@culmen/mcp": patch
---

PromptEditor and Comments take `submitShortcut="mod+enter"`, so Enter starts a new line and Ctrl or Command and Enter send. By default Enter still sends, and now Ctrl or Command and Enter send too, unless both `onQueue` and `onSteer` are given while a response streams. Then they still do the other of the two. With `"mod+enter"`, the Enter key of a phone keyboard says that it starts a line.

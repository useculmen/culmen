---
"@culmen/core": minor
---

Messages keep their images, audio, video and documents. The AG-UI, TanStack AI and ACP adapters give each one as a `file` part, and a tool call lists what it returned in `files`. An address that could run code is left out.

**Breaking:** code that reads `text` from every part that is not a tool call now needs to check for `file`.

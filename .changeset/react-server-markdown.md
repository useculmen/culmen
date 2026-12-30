---
"@culmen/react": minor
"@culmen/mcp": patch
---

A server component can draw Markdown on the server. It sends a script only when the text has a task list, so an article no longer loads the parser and the code colors, about 30 kB gzip in the build of an example app. There, Markdown also takes `highlight`, `code`, `mention` and `citation`.

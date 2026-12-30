---
"@culmen/react": minor
"@culmen/mcp": patch
---

A server component can draw Markdown on the server. The parser and the code colors stay there, about 30 kB gzip in the build of an example app. Task marks, math and diagrams still run in the browser, and Next.js sends their code, about 5 kB gzip, also when the text has none. There, Markdown also takes `highlight`, `code`, `mention` and `citation`.

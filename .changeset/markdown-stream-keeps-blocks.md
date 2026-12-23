---
"@culmen/core": patch
"@culmen/solid": patch
---

Markdown and CodeBlock change only the text that grew while a response streams. They used to rebuild the whole open list, table or code block on every token, which also lost a text selection inside it.

---
"@culmen/core": minor
---

Add the behavior around the text of DocumentEditor as `@culmen/core/engines/document-session`, so every framework package shares it. An editor made with `@culmen/core/engines/document` can show itself again with `restore` after `destroy`, with its text, selection and undo steps.

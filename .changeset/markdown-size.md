---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

Markdown and GenerativeMarkdown take `size="lg"`, a reading size for documents. Markdown now takes its look from Prose. A Culmen component inside Markdown keeps its own look.

**Breaking:** `--culmen-prose-code-bg`, `--culmen-prose-rule` and `--culmen-prose-link` replace the same three variables of Markdown. In HTML you wrote by hand, a `culmen-markdown` element needs the `culmen-prose` class too.

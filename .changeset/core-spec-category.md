---
"@culmen/core": minor
---

Replace `tier` with `category` in `ComponentSpec`. The `Tier` type is gone. `@culmen/core` exports `categories`, which lists each category in order with its label, its group and the test a component meets to belong to it, and the `Category` type of its keys. Every spec sets `category` to one of `foundations`, `actions`, `forms`, `navigation`, `overlays`, `data-display`, `feedback`, `layout`, `ai` or `agentic`.

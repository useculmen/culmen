---
"@culmen/mcp": minor
---

`search_components`, `check_plan`, `search_icons` and the outline of `get_component` answer with structured data that a client can read without parsing text. `search_icons` now puts its list in `searches`, and `check_plan` always returns `summary` and `findings`. The text of these answers is the same JSON without line breaks, so it takes fewer tokens. A component name that Culmen does not have is now an error.

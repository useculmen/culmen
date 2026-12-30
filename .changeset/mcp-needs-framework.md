---
"@culmen/mcp": minor
---

`search_components`, `get_component`, `compare_components`, `check_plan` and `export_surface` now need `framework`, `solid` or `react`. It used to be `solid` when left out, so an agent in a React app could get Solid code without noticing. Each answer names the framework it is for, so the answers of `search_components` and `check_plan` have a new shape: `{ framework, searches }` and `{ framework, findings }`.

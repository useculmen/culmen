---
"@culmen/css": patch
---

Suggestions, MessageActions, DataTable's empty row and ButtonGroup keep their own styles when `button.css` or `table.css` loads after them. Suggestions stay regular weight, a pressed Helpful button keeps its accent, the empty row keeps its padding, and grouped buttons keep square inner corners.

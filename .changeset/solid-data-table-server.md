---
"@culmen/solid": patch
---

`DataTable` applies its data and columns while it renders instead of in an effect, so a server render holds its header and rows.

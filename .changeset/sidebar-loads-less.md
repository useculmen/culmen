---
"@culmen/solid": patch
"@culmen/react": patch
---

Sidebar loads its drawer when it first becomes narrow, and its tooltips when one first shows, so an app that shows only the sidebar loads far less. While only icons show, `tooltip` names the entry through `aria-label`.

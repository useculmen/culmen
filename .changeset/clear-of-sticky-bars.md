---
"@culmen/core": patch
"@culmen/css": patch
---

On a page that scrolls, a focused control or a linked heading no longer hides under the header of AppShell. A page with a Sidebar stays as it was. The same holds for the buttons of DiffView under its header and for the caret of DocumentEditor under its toolbar. When CommandPalette is part of a page, its search field shows focus.

Safari does this for linked headings only. The caret stays clear in Chrome and Edge.

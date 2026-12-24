---
"@culmen/core": patch
"@culmen/css": patch
"@culmen/solid": patch
---

The `Body` of Drawer, Dialog and AlertDialog keeps a `tabindex` that the app sets, and a field that takes the focus stays clear of the edge of the scrolling content.

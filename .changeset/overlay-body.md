---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

Add `Drawer.Body`, `Dialog.Body` and `AlertDialog.Body`. Put the content in one, and only the content scrolls, between the title and the buttons.

**Breaking:** Content outside a body scrolls the whole panel, with its title and buttons. Put it in a body to keep them in place.

---
"@culmen/solid": minor
---

People can move the items of a Tree by dragging a row with a mouse or a pen, with Alt and an arrow key, or from a menu that opens on a right click, on Shift with F10 and when a finger holds a row. Give Tree `onItemsChange` to turn it on, with `items` or the new `defaultItems`. `accepts` says where an item may go, and the app can refuse each move, whose details hold enough to undo it.

Without `onItemsChange`, a Tree works as before. With it, Alt with the left or right arrow moves an item and no longer opens or closes a whole branch.

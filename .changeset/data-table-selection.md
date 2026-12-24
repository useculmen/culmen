---
"@culmen/core": patch
"@culmen/solid": patch
---

DataTable counts every id of a controlled `selection`, also when the app filters the rows before it passes them, so the bar and the app agree on what an action changes. It says "2 selected, 1 not shown" instead of "hidden by filters".

---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

DiffView can fold long runs of unchanged lines behind a button that says which lines it holds: set `fold`. Pass the whole file as `newText` or `oldText`, and the lines the patch leaves out can be opened too. `openFolds` and `onOpenFoldsChange` control the open folds.

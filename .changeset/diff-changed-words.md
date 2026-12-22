---
"@culmen/core": minor
---

`@culmen/core` finds the words that changed inside a replaced line, pairs a removed line with the added line that replaces it, folds long runs of unchanged lines and colors the code of each side of a diff. `diffHunks` gives every hunk of a patch a key that stays the same when lines before it come or go, so an app can stage each hunk as one change.

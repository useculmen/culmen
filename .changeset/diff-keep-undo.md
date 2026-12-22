---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

A person can keep or undo each change in DiffView. Stage one change per hunk of `diffHunks` with `createStagedChanges`, then pass `changes`, `onKeep` and `onUndo`. DiffView shows whether each change is waiting, saving, kept, undone or could not be saved, says the result to screen readers, and never edits text itself.

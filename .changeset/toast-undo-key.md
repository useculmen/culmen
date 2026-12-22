---
"@culmen/core": minor
"@culmen/solid": minor
---

Ctrl+Z, or Cmd+Z on a Mac, runs the latest undo of any Toaster on the page when no text field has focus. Wrap the action in `undoAction` to mark it: `action: undoAction({ label: "Undo", onAction })`. An undo runs once per toast, also when `dismiss: false` keeps the toast and both the button and the keys are used.

---
"@culmen/core": minor
---

Add the Form spec as `@culmen/core/specs/form`. The form engine finishes a save made on change when the form goes away, names the required answers that such a save waits for, and tells the app that nothing is unsaved as soon as `onSave` has the changes. In a conflict it saves an answer over theirs only once the person decides. A list field can name its rows with `rowLabel` and its button with `addLabel`.

---
"@culmen/core": minor
---

`pastePolicy(text, { maxPasteLength })` says whether pasted text goes in as `"text"` or becomes an `"attachment"`: only text longer than `maxPasteLength` does, and without a limit every paste stays text. The PromptEditor spec documents pasting, and the `promptEditor.pastedFile` and `promptEditor.pastedAsFile` messages name the file and say it was attached.

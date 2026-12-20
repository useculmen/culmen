---
"@culmen/solid": minor
---

PromptEditor takes `maxPasteLength`. With it and `onAttach`, pasted text longer than that becomes a `text/plain` file named "Pasted text.txt" (from the `promptEditor.pastedFile` message), which goes through the same type, size and count checks, `onAttach` and `onReject` as a dropped file, and the status says once that the paste was attached. Without it, pasting works as before: plain text only, never markup, and token text such as `[@Ada](mention:ada)`, or a copy from another PromptEditor, becomes tokens.

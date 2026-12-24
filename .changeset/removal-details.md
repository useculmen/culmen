---
"@culmen/solid": minor
---

A callback that removes something says who asked for it. `onRemove` on Attachments, `onRemoveAttachment` and `onRemoveQueued` on the prompt components now pass the change details after the id, and `onRemove` on LinkPreview passes them instead of the mouse event.

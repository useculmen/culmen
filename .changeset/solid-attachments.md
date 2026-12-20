---
"@culmen/solid": minor
---

Add Attachments, which lists the files attached to a prompt from an `attachments` array of `Attachment` values. Each file shows its kind, name and size, or its upload progress or error. Pass `onRemove` to show a remove button on each file; after a removal, focus moves to the next file's remove button, or the previous one, and when the list is empty the app decides where focus goes. It announces once, politely, when an upload finishes or fails. It needs `IconProvider` and `FileIconProvider` to draw its icons.

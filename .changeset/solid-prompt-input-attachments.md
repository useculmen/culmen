---
"@culmen/solid": minor
---

PromptInput lists attached files with Attachments, so each file shows its kind and size. Picked, dropped and pasted files are all checked against `accept` and the new `maxFiles` and `maxFileSize` props; before, dropped and pasted files skipped `accept`. Files that fail are left out, a line under the field says why, and `onReject` receives each file with its reason. The line clears on the next attach, edit or send. When the last file is removed, focus returns to the field. Remove buttons now read the `attachments.remove` message; `promptInput.removeFile` is still accepted in overrides but no longer used. PromptInput needs `IconProvider` and `FileIconProvider` to draw the icons of attached files.

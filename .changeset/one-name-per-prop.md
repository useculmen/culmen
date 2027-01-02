---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/react": minor
"@culmen/solid": minor
---

**Breaking:** Props that hold the same thing have the same name in every component.

- The name of a file is `fileName`: it was `name` in FilePreview, FileViewer and PdfViewer, and `exportName` in DataGrid and DataTable.
- The largest and smallest file are `maxFileSize` and `minFileSize` in FileUpload, in the limits of `checkAttachments` and in those of DataImport.
- A length of time in seconds is `duration`: it was `seconds` in Reasoning and ToolCallGroup, and `toolCallSeconds` in MessageParts and the runs engine is now `toolCallDuration`.
- Question takes its `question`, and FileUpload takes the text of its drop zone as `dropLabel`. Both were `prompt`, which is now only what a person sends to an agent.
- Stepper takes `step` and `onStepChange`, like Form, Tour and SignIn.
- A true or false value has no `is` in front: `outline` in DataGrid, `you` and `outside` in AccessList, `secret` in ChangeHistory, `unread` in NotificationCenter and `on` in NotificationSettings.
- **Rewrite stored change history before you update.** A change saved with `isSecret: true` shows its value until the field is called `secret`.

Saved views are brought up to date when they open.

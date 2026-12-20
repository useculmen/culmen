---
"@culmen/core": minor
---

Add a framework-free attachment model. `Attachment` describes one attached file with an optional upload `status` (`"uploading"`, `"ready"` or `"error"`), `progress` from 0 to 1 and an `error` reason. `checkAttachments(files, attached, { accept, maxSize, maxFiles })` splits files into accepted and rejected ones, with the reason `"type"`, `"size"` or `"count"`; `accept` takes the grammar of the HTML `accept` attribute. `formatFileSize(bytes, locale)` writes a size such as "1.5 kB" in the locale, rounding the way FileUpload does. New `attachments.*` messages name the list, its remove buttons, upload states and rejections.

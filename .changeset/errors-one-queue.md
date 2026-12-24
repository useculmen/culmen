---
"@culmen/core": minor
"@culmen/solid": minor
---

Errors that appear in FileUpload, InlineEdit, PromptInput, PromptEditor, Annotations, AudioClip, ImageCropper and MemoryPanel wait for their turn in the queue of the page, so they no longer talk over an approval. FileUpload also says which file it was. An error that is gone before its turn is not read. The new `announceContents` in core does this for any element.

These errors now have the role `status` instead of `alert`. A test that finds one by its role needs that change.

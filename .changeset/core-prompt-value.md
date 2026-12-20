---
"@culmen/core": minor
---

Add a framework-free prompt value: `PromptValue` is text and `PromptToken`s (`type`, `value`, `label` and an optional `"pending"` or `"unresolved"` status) in order. `promptToText(value)` writes it as text with each token as `[@label](type:value)`, the format UI SDK's token input copies and parses. `isPromptEmpty(value)` is true for whitespace and no tokens. `canSubmitPrompt({ empty, attachments, streaming, disabled })` is the one rule for when a prompt can be sent: never while a reply streams or the prompt is disabled, never while a file is still uploading or failed, and only with text or a file. `matchesPromptOption(option, query)` is the rule `filterPromptOptions` applies to each option, and `describeRejections(rejected, limits, t, locale)` writes the one line that says why files were turned away.

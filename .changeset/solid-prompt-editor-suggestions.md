---
"@culmen/solid": minor
---

PromptEditor takes `suggestions`, whole prompts offered for one click before typing. It lists them with Suggestions, as a group named "Suggested prompts", above the field while the prompt is empty, nothing is attached, no reply streams and the field is enabled, whether or not it has focus. Choosing one fills the field with it as one undo step, reported to `onValueChange` with the reason `"suggestion"`, and moves focus to the field with the caret at the end; it does not send.

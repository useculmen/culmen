---
"@culmen/core": minor
---

Rename `PromptSuggestion` to `PromptOption`, `filterPromptSuggestions` to `filterPromptOptions` and `insertPromptSuggestion` to `insertPromptOption`. An option is one item in a command or mention menu; a suggestion is a whole prompt, as in Suggestions. The PromptInput spec's parts are now `options`, `option`, `optionLabel` and `optionDetail`, and the message key is `promptInput.options`.

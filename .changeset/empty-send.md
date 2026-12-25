---
"@culmen/css": patch
"@culmen/core": patch
"@culmen/solid": patch
"@culmen/react": patch
---

Send in PromptInput is gray while there is nothing to send, as it is in PromptEditor. It carries `aria-disabled="true"` then, so copy the new markup if you use the CSS alone.

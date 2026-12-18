---
"@culmen/core": patch
"@culmen/solid": patch
---

RadioGroup sets `required` on each of its radios when `required` is true, so a form will not submit until one is checked and the browser reports the missing value.

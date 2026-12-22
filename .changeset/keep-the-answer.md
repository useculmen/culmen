---
"@culmen/core": patch
"@culmen/solid": patch
---

RadioGroup and NativeSelect keep the answer a person picked when `defaultValue` changes, and a form reset then goes to the new default.

---
"@culmen/solid": patch
---

RadioGroup and NativeSelect keep the person's choice when the app gives them new `items`, a new `defaultValue` or another new prop, such as `invalid` after a failed submit. When their form is reset, they go back to their current `defaultValue` instead of being emptied. A NativeSelect without a value, a default or a placeholder keeps its option too, so a form still sends it.

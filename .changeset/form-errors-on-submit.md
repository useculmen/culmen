---
"@culmen/core": minor
"@culmen/solid": minor
---

**Behavior change:** `fieldProps` from the TanStack Form adapter shows a field's error after the first submit instead of while the person types, and clears it as soon as the value is valid. Pass `{ showErrors: "blur" }` to also show it once the person leaves the field.

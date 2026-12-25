---
"@culmen/core": patch
"@culmen/solid": patch
"@culmen/react": patch
---

Form fields keep the `id` and `aria-describedby` that the app gives them, beside their own label, help text and error. `Field` takes the two in its new `control` prop.

---
"@culmen/core": minor
---

Run A2UI v0.9 function calls and checks. `a2uiBasicFunctions` implements required, regex, length, numeric, email, and, or, not, formatString, formatNumber, formatCurrency and pluralize. `resolveA2uiNode(surface, functions?)` resolves calls in props and lists each node's failed check messages as `errors`; `createA2uiAction` takes the same functions. Unknown functions still resolve to undefined.

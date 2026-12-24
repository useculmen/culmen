---
"@culmen/core": minor
---

A filter list can hold a `FilterGroup`, which matches all or any of its rules and can nest. Add `replaceRule`, `removeRule` and `ruleAt`.

**Breaking:** `filters` is typed `readonly FilterRule[]` where it was `readonly GridFilter[]`, so code that reads filters back checks `isFilterGroup` first.

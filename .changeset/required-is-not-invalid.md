---
"@culmen/core": patch
"@culmen/solid": patch
"@culmen/react": patch
---

A required Checkbox, Switch, RadioGroup, SegmentedControl, Rating or NativeSelect no longer reads as invalid to a screen reader before a person has answered. The controls now carry `aria-invalid="false"` until `invalid` is set, so copy the new markup if you use the CSS alone.

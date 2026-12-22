---
"@culmen/core": minor
"@culmen/solid": minor
---

`Card`, `Alert`, `Avatar` and `Tabs` are now also components that draw the whole thing from props, such as `<Card title="Plan" footer={actions}>`. Their parts work as before.

The markup of `Avatar` names the person on the root, with `role="img"` and `aria-label`, so a screen reader reads the name and not the initials.

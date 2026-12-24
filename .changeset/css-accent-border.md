---
"@culmen/css": minor
"@culmen/core": minor
---

Edges, lines and marks in the accent color use `--culmen-color-accent-border`, so a theme with a pale accent keeps them visible. It follows `--culmen-color-accent-bg` on the `.culmen` root, and a section below the root that overrides the accent sets both. An app that overrides `--culmen-checkbox-checked-bg`, `--culmen-radio-checked-bg`, `--culmen-switch-on-bg`, `--culmen-calendar-selected-bg` or `--culmen-approval-request-approve-bg` sets the matching `-border` property too.

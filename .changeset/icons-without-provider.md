---
"@culmen/solid": minor
"@culmen/core": minor
---

Components import the icons they draw, so Dialog, Alert, Calendar, Toast and the others show them with no `IconProvider`. The provider is needed only for icons given by name.

`alertIcons`, `toastIcons`, `planStepIcons`, `toolCallIcons`, `agentStatusIcons` and `attentionKindIcons` in `@culmen/core` now hold the drawings instead of their names. Read `.name` for the name.

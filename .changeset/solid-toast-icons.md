---
"@culmen/solid": minor
---

Each toast leads with a status icon for its type and closes with an `IconButton`, so `Toaster` needs an `IconProvider`. Error toasts and toasts with an action now stay until dismissed, unless given a `duration`. `toast` is now Culmen's own queue, so a toast sent to the `toast` of `@ui-sdk/solid` no longer shows in a `Toaster`.

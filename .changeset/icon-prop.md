---
"@culmen/solid": minor
"@culmen/core": minor
"@culmen/css": minor
"@culmen/tokens": minor
"@culmen/mcp": patch
---

Every component that takes an icon accepts a name or an icon imported from `@culmen/icons`, which needs no `IconProvider`. `Icon` takes it as `icon`, which replaces `name`. `twoTone` colors the part that carries the meaning, and `animated` plays the icon's motion once on hover and keyboard focus, over the new `duration.icon` token.

---
"@culmen/core": minor
---

A `Reference` names a part of the screen: a whole surface, items, cells, a passage or a span of time. It travels as an address in a prompt or a response, an approval and a comment can be about one, and `createReferences` finds and shows it.

**Breaking:** `AnchorStatus` is now `ReferenceStatus`. A reference to a screen that is not open is `unknown`, and only a target that is gone is `missing`.

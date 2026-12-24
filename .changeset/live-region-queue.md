---
"@culmen/core": minor
"@culmen/solid": minor
---

LiveRegion speaks through the shared announcer, so two regions on a page no longer talk over each other. It also takes a `topic`, whose newer text replaces the one that waits, and a `level`.

**Breaking:** an app can no longer read `aria-live` from its element once it runs, because it is `off` there.

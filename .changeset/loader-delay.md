---
"@culmen/tokens": minor
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/mcp": patch
---

Spinner and Skeleton stay invisible for the first 300 ms, set by the new `--culmen-duration-loader-delay` token, so a short wait shows no flicker. `createLoading` in `@culmen/solid/loading` keeps a loader that has appeared on screen for at least 300 ms. The `culmen` skill says when to use it.

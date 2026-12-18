---
"@culmen/tokens": patch
---

Declare token custom properties on each `.culmen` root as well as `:root`. Bundlers that lower `light-dark()` for older browsers, such as Vite with its default target, now keep every color instead of resolving them to nothing.

---
"@culmen/solid": minor
---

A2uiSurface no longer loads an agent's image, video or audio by default. Each one shows as a link to its source until the new `media` prop allows it: pass the origins to load from, or a function that returns the URL to load. Custom renderers get the policy as `media(url, kind)`.

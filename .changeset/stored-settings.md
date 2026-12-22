---
"@culmen/core": minor
"@culmen/solid": minor
"@culmen/mcp": patch
---

`browserStorage` from `@culmen/core/url-state` keeps settings such as a collapsed sidebar in local storage, through `createUrlState`. A page rendered on a server hydrates with the defaults first, then takes the state from the URL or from storage. A custom source can say what the server read with `readOnServer`.

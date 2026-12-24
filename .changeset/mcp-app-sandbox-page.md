---
"@culmen/core": patch
"@culmen/solid": patch
---

Tighten the built-in sandbox page of McpAppFrame. It now has a `blob:` address, so a page whose content security policy sets `frame-src` must allow `blob:` there.

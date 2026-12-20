---
"@culmen/solid": patch
---

Sidebar entries keep their element when an attribute changes after mount, so a server-rendered sidebar hydrates in place, and `Sidebar.MenuLink` no longer renders `type="button"` on its anchor on the server.

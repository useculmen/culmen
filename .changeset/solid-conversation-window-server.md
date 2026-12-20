---
"@culmen/solid": patch
---

`ConversationWindow` renders on the server. It creates the observer that measures its turns when the first turn mounts in the browser, instead of while it renders.

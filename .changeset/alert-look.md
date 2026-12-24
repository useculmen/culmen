---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

Alert has a solid status icon, a dark title, a soft outline and no side stripe. It takes `actions` for buttons and `onClose` for a close button, with `Alert.Actions` and `Alert.Close` for other layouts.

**Breaking:** `--culmen-alert-icon` replaces `--culmen-alert-title`. In HTML you wrote by hand, put `data-own-icon` on an alert whose icon is not a status icon.

---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

`Branch` is now `MessageVersions`, because it steps through the versions of a message. The old name is gone.

To move over:

- Import `MessageVersions` from `@culmen/solid/message-versions`, `message-versions.css` from `@culmen/css`, and the spec from `@culmen/core/specs/message-versions`.
- In your own CSS, `culmen-branch` in class names becomes `culmen-message-versions`, and `--culmen-branch-fg` becomes `--culmen-message-versions-fg`.
- `branchMessages` is now `messageVersionsMessages`, and translation keys start with `messageVersions.` instead of `branch.`.

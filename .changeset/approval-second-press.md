---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

ApprovalRequest says whether an action can be undone with `undo`, and offers a way to send the agent back with `onRevise`. **Behavior change:** a high-risk request now calls `onApprove` on the second press. The first press asks the person to check the details, and a double click or a held Enter does not count as the second. The request goes back to the first press when focus leaves the button or the request changes.

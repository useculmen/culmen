---
"@culmen/core": minor
"@culmen/react": minor
"@culmen/solid": minor
"@culmen/css": patch
"@culmen/mcp": patch
---

Ctrl and Enter, or Command and Enter on Apple devices, submit the form from every long text field: TextArea, the long texts of Form and RequestForm, the note of Question and CodeField. Breaking: TextArea does this by default, so remove `submitShortcut="mod+enter"`, and set `submitShortcut={null}` where a form should not go out that way. It now takes only Command on Apple devices and only Ctrl elsewhere. The notes of PlanReview and Handoff and the edited action of ApprovalRequest never submit a form around them.

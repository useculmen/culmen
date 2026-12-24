---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

Invisible characters, characters that change the direction of text and unusual spaces show as codes, such as `U+202E`, in CodeBlock, DiffView, the code of Markdown, and the names in ToolCall and ApprovalRequest. Copying a CodeBlock gives the original text. ApprovalRequest takes the exact `action`, with an `actionLanguage` for its colors, says when it holds such characters, and then does not offer to allow it always. `splitHidden`, `hasHidden` and `writeHidden` in `@culmen/core` do the same for an app's own text.

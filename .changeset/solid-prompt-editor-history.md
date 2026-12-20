---
"@culmen/solid": minor
---

PromptEditor takes `history`, the earlier prompts, oldest first, which the app keeps and appends to on send. ArrowUp brings back the previous one and ArrowDown the next, then the draft that was there before, when the caret is at the start (ArrowUp) or end (ArrowDown) of the prompt or an earlier prompt shows unchanged. Never while options are open, an input method composes or a completion shows. Each recall is one undo step, puts the caret at the end and reaches `onValueChange` with the reason `"history"`. Edits to a recalled prompt last until the history changes or a prompt is sent.

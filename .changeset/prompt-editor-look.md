---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

PromptEditor is one row until the prompt needs more. `layout="stacked"` keeps the field on its own row as before. The model choice is a ModelPicker, so `models` also takes a provider, a description and abilities. Send reads as disabled until there is something to send, files dragged over the field show where they land, and suggestions and queued messages sit above the box.

**Breaking:** a `culmen-prompt-editor__box` element now holds the border, the background and the padding, so a class on the form that styled those moves to it. `.culmen-prompt-editor__model` replaces `.culmen-prompt-input__model` here.

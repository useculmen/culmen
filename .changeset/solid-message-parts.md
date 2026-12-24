---
"@culmen/solid": minor
---

Add MessageParts, which draws everything a message holds from its data: text, reasoning, tool calls, files and sources. Give it the `parts` of a `ChatMessage` inside a Message. With `toolCall` you draw a tool call yourself, and with `onOpenFile` a picture or a file opens in your app. A picture, a sound or a video from an address shows as a link until `media` allows its origin, your own included, so an agent cannot make the browser load an address of its choice.

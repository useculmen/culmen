---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

`ConversationWindow` is now `MessageFeed`. The old name is gone.

To move over:

- Import `MessageFeed` from `@culmen/solid/message-feed`, `message-feed.css` from `@culmen/css`, and the spec from `@culmen/core/specs/message-feed`.
- In your own CSS, `culmen-conversation-window` in class names and custom properties becomes `culmen-message-feed`.
- In core, `windowConversation` is now `windowMessages`, and the type of what it returns is `MessageWindow`.

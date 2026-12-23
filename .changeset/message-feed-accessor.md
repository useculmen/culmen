---
"@culmen/solid": minor
---

MessageFeed, which was ConversationWindow, passes `children` an accessor, as VirtualList does, so a message that streams changes in place instead of being rebuilt. Change `{(turn) => <Message>{turn.text}</Message>}` to `{(turn) => <Message>{turn().text}</Message>}`.

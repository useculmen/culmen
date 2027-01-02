---
"@culmen/core": minor
"@culmen/react": minor
"@culmen/solid": minor
---

**Breaking:** A callback that asks the app to do something starts with the verb. In McpAppFrame, `onToolCall` is now `onCallTool`, `onResourceRead` is `onReadResource`, `onLinkOpen` is `onOpenLink` and `onMessageSend` is `onSendMessage`. In Tabs, `onItemClose` is `onCloseItem`. In ChatWidget, `onGreetingDismiss` is `onDismissGreeting`.

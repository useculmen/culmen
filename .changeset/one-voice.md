---
"@culmen/core": minor
"@culmen/solid": minor
---

Conversation, ToolCall, ApprovalRequest, RequestInbox, AgentStatus and ActivityLog speak through one queue. An approval is read before anything else. A finished response is read once, by its first sentences and the number of words left, and not while it streams. A tool that finishes and a run that starts are read only at the level `full`.

---
"@culmen/core": minor
"@culmen/mcp": patch
---

The spec categories `ai` and `agentic` are now `conversation` and `agents`. Conversation holds every part of a chat, between people, agents or both. Agents holds what follows, answers or steers an agent's work, or shows what it made. Markdown, CodeBlock, DiffView, FileChanges, TerminalOutput, Annotations and ActivityLog are now under Data display, and Shimmer is under Feedback. Only code that reads `category` from a spec has to change.

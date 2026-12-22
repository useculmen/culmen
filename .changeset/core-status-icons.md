---
"@culmen/core": minor
---

`planStepIcons`, `toolCallIcons` and `agentStatusIcons` name the icon for each state, and `agentStatusStates` lists the AgentStatus states. The Plan, ToolCall and AgentStatus specs render a status icon from the shared sprite: a spinner while work runs, then success, error, pending, blocked, pause, circle or dashed circle. AgentStatus's `dot` part is now `icon`, and its `--culmen-agent-status-dot-*` variables are now `--culmen-agent-status-icon-size` and `--culmen-agent-status-icon-color`.

---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

Components that show how far work has got share one prop name, `status`, and one set of words.

To move over:

- ToolCall and AgentStatus take `status` instead of `state`, and carry `data-status` instead of `data-state`.
- ToolCall: `input-streaming` is now `preparing`, `awaiting-approval` is `waiting`, and `succeeded` is `done`. A tool call in a `ChatMessage` has `status` too, so convert messages you have stored. The AG-UI and TanStack AI adapters give the new words.
- AgentStatus: `working` is now `running`, and `error` is `failed`.
- TerminalOutput: `succeeded` is now `done`.
- A step of a Plan: `active` is now `running`.
- An attachment: `error` is now `failed`.
- In core, `ToolCallState`, `toolCallStates` and `ToolCallNextState` are now `ToolCallStatus`, `toolCallStatuses` and `ToolCallNextStatus`. `AgentStatusState` and `agentStatusStates` are now `RunStatus` and `runStatuses`. `ToolCallStateName` from `@culmen/solid/tool-call` is now `ToolCallStatusName`.
- In `@culmen/core/engines/runs`, the event `run.state` with `state` is now `run.status` with `status`, and a run takes the same words as AgentStatus. Convert run logs you have stored, with the tool calls and plan steps inside them.
- Translation keys follow the words, such as `toolCall.done` and `agentStatus.running`. The texts are the same.

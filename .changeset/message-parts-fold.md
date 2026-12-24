---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

MessageParts folds two or more tool calls in a row into the line of a ToolCallGroup. Give `toolCallSeconds` to say how long the calls of a line took. Calls that your own `toolCall` draws fold too, and stay in view while they wait for a person. `groupToolCalls` in the core puts the calls together.

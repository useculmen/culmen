---
"@culmen/core": minor
"@culmen/mcp": patch
---

When an A2UI message holds a component that is not valid, `receiveA2uiMessage` leaves out only that one and keeps the others. The reply is still an error, and says what to send again. To refuse the whole message, as A2UI's strict mode does, call `readA2uiMessage` first and send its error. The tool of `@culmen/mcp` that writes a surface as source still refuses the whole message.

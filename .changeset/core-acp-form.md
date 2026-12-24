---
"@culmen/core": minor
---

An Agent Client Protocol agent can ask for several values at once. `createAcpClient` puts such an elicitation in the run as a request of the kind `form`, and sends the values back, or `decline` when the person skips it. One field that is not a choice or plain text, such as a number or a date, becomes a form too. The `elicit` option now gets only the elicitations that no question or form can show, or that belong to no session.

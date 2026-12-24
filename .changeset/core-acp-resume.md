---
"@culmen/core": minor
---

Resume an Agent Client Protocol session after a lost connection. `createAcpClient` takes a `connection` signal, and its client has `resume`. A run stays as it was until you resume or load it, a request that the agent asks again keeps its answer, and `load` adds the messages that the log missed.

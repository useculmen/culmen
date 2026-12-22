---
"@culmen/core": minor
---

Add `@culmen/core/engines/runs`, one event log for agent runs from any protocol. `createRunLog` orders events, drops repeats after a reconnect, replays the state at any moment and keeps what an agent reports apart from what a person decides. `openRequests` lists what still needs an answer.

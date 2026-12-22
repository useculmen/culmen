---
"@culmen/core": minor
---

The run log in `@culmen/core/engines/runs` holds what a plan review and a budget need:

- An approval can say what it is about, such as a plan version, and list the options the agent offers. A question can say that it takes a typed answer with `other`. `decide()` records only an answer that fits the request, and always records a refusal.
- A plan version or artifact version keeps its text once reported, so an agent cannot change what a person was asked about.
- Costs are kept per currency. A usage event takes `cost` as `{ amount, currency }` to add, or `totalCost` for the total so far. `usage.cost` in the state is now `usage.costs`.
- Usage can say how full the context window is, a run can be renamed with `run.titled`, a comment can be resolved, and a snapshot can replace a whole conversation.

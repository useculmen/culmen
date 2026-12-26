---
"@culmen/core": minor
---

Add `@culmen/core/engines/form`, the logic of a form without a framework: `defineFields` with the types of its values, `readFormData` for a server, `fieldText`, and a session that holds values, problems, saves, steps, list rows and conflicts, and offers the form to an agent. A field of RequestForm can now say in its own words what is wrong, with `problems`.

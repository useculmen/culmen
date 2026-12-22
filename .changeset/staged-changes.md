---
"@culmen/core": minor
---

`@culmen/core/engines/operate` holds the changes agents propose or make until a person keeps or undoes them. `createStagedChanges` works for a grid cell, a form control or a part of a file, undoes one agent without touching what a person changed since, and never overwrites a value that changed elsewhere without asking.

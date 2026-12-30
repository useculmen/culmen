---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/react": minor
---

Let several people and agents move cards on one Board at the same time. `orderCards` gives each card its place, and `movePatches` turns a move into a change of shared records, such as `yjsRecords`. `createRecordSteps` from `@culmen/core/engines/together` gives an app an Undo that takes back only a person's own changes. Give Board `people`, and each card shows who is on it.

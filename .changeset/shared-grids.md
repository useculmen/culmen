---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/react": minor
---

Let several people and agents edit one DataGrid at the same time. `createSharedRows` makes the source of a grid from shared records, such as `yjsRecords`. Edits of different cells in one row all stay, and a cell that two people edit asks which value to keep. Give DataGrid `people`, and each cell shows who is on it. When someone removes the row a person is on, typing and pasting change nothing until the person goes to a cell.

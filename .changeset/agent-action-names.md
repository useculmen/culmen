---
"@culmen/core": minor
---

`operator.offer` throws when an action has a name that models or browsers refuse. Before, an action whose name held a space was missing from WebMCP without a message. A name starts with a letter or `_` and has at most 64 letters, digits, `_` and `-`. An `actionNoun` of ChangeHistory, DataImport or JobTray can hold spaces, as it can in Form: "Sales order" makes `readSalesOrder`.

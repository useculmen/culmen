---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/react": minor
"@culmen/solid": minor
---

**Breaking:** The second line of text under a label or a title is called `description` everywhere, where many components took `detail`. This changes Handoff, RequestForm and UndoDeadline, the rows, fields and options of AccessList, ActivityLog, CodeField, DataImport, Form, JobTray, NotificationCenter, NotificationSettings, PermissionRules, Plan, Question, RequestInbox, ResponseCompare and Timeline, and the requests and jobs of the engines. The parts and class names follow, such as `culmen-job-tray__description`. In UndoDeadline the hidden text with the time left is now the part `deadline`. Saved views are brought up to date when they open.

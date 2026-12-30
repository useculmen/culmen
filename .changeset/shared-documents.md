---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
"@culmen/react": minor
---

Let several people and agents edit one document at the same time. Give DocumentEditor `shared`, such as `yjsText(doc.getText("plan"))`, and everyone's words stay, also after someone was offline. Undo takes back only a person's own changes. Give it `people`, such as `yjsPeople(awareness, me)`, and the caret and selection of each other person show with a name. Your app keeps the connection and the saving.

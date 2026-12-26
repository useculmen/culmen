---
"@culmen/solid": minor
---

Add DataImport, which takes the rows of a CSV, TSV or .xlsx file into the app. The person chooses the file and, when a spreadsheet has several, the sheet, matches its columns to your fields, fixes or skips wrong rows and sees what was imported. It sends the rows in batches, goes on after a failed one, and with the `list` of a JobTray it keeps going when the page changes.

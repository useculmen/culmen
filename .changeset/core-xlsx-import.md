---
"@culmen/core": minor
---

The import engine reads .xlsx files. `readFileTable` takes a CSV, TSV or .xlsx file and loads the code for spreadsheets only when it needs it. An import session names the visible sheets as `sheets`, reads another one with `setSheet`, keeps long numbers that a person agrees with through `keepNumbers`, and says how many hidden rows, columns and sheets there are. `openZip` checks the checksum, the place and the packing of each entry, refuses encrypted and zip64 files, and takes `maxUnpacked` and `maxEntries` for files that people upload. Without them it now refuses a file with more than 10,000 entries or 1 GB of unpacked data. `readXmlText` and `readStoredText` turn escaped text back.

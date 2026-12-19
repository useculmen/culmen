---
"@culmen/css": patch
---

Each component stylesheet now imports the stylesheets of the components it renders, so `@culmen/css/date-picker.css` alone brings in Button, Calendar and Field. Twenty-eight stylesheets gain these imports.

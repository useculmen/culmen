---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/react": minor
"@culmen/solid": minor
---

The browser's find in page finds text in the closed sections of Accordion and Collapsible and opens them, and so does a link on the page to an id inside one. Closed sections now stay in the page, also in what a server sends, so their content starts at once and their fields are checked and sent with the form. A section opens when one of its fields holds the form back. Set `hiddenUntilFound={false}` to draw a section only once it opens. Disabled sections stay out of the page as before.

---
"@culmen/solid": minor
"@culmen/react": minor
"@culmen/mcp": minor
---

No part takes the `render` prop of UI SDK any more. It replaced the element of a part, which the styles and accessibility of Culmen rely on. For a link that a router draws, wrap `Link` or `ButtonLink`.

`check_plan` therefore reports a control inside another control, whatever props the outer one has.

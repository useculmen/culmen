---
"@culmen/mcp": patch
"@culmen/react": patch
"@culmen/solid": patch
---

`check_plan` takes every icon by its name or import, and names the closest one for a name that does not exist. It no longer refuses what only code can pass, such as a group in CommandPalette, `groups={[4, 6, 5]}` on TextField or a data URL as the image of LinkPreview. The docs pages say that such a prop takes any icon.

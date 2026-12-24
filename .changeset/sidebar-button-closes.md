---
"@culmen/core": minor
"@culmen/solid": minor
---

On a narrow screen, pressing `Sidebar.MenuButton` closes the drawer, as a link does. A button with `aria-expanded` or `aria-haspopup` keeps it open, and so does preventing the default. `setOpenNarrow(false, () => element)` of `useSidebar` says where the focus goes.

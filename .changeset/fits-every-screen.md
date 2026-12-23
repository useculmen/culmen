---
"@culmen/css": patch
"@culmen/core": patch
"@culmen/solid": patch
---

Components fit narrow screens. A wide DataTable scrolls inside its own frame, now in a `culmen-data-table__scroll` element, instead of pushing the page sideways. The frame takes keyboard focus, so arrow keys can scroll it. With `stickyHeader` it does neither, because the header sticks to the page. Tabs wrap to a second row when they do not fit. Card, Item and Empty count their padding in the width you give them. The open panel of NavigationMenu and the calendar of the date pickers stay on the screen, and Calendar centers its months when they wrap or have room to spare.

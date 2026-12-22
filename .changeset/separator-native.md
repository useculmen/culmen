---
"@culmen/solid": minor
---

Separator is a plain `div` and no longer loads UI SDK, so alone it is 0.4 kB after gzip instead of 14.8 kB. It takes the props of a native `div`, without UI SDK's `render`, and its `class` and `style` no longer take a function.

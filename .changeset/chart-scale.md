---
"@culmen/core": patch
"@culmen/solid": patch
"@culmen/react": patch
---

Charts work out their own scales and ticks instead of loading d3-scale, so an app with a chart is about 9 kB smaller. Every chart looks the same.

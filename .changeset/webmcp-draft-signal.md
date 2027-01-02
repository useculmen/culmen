---
"@culmen/core": patch
---

`connectWebMcp` withdraws its tools again in browsers that follow the December 2026 draft of WebMCP, where `window.toolManager` takes the signal as part of the tool. Without it, tools stayed after the app withdrew them, and a changed tool was refused.

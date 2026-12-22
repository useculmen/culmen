---
"@culmen/solid": minor
---

Every field, `PromptInput`, `PromptEditor`, `CommandPalette`, `Branch`, `DataTable`, `Sidebar.Provider`, `ThemeProvider` and the disclosures pass `ChangeDetails` as the second argument of their `on…Change` callbacks. Call `details.cancel()` to refuse a change and leave the component as it was. Components that hand their props straight to UI SDK, such as `Tabs` and `Dialog`, keep passing its details, which have the same shape but never an `agentId`. `PromptEditor` passed only the reason before, which is now `details.reason`.

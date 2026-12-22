---
"@culmen/core": patch
"@culmen/icons": minor
"@culmen/mcp": patch
"@culmen/solid": minor
---

An icon given by its name, such as `icon="search"`, draws with no `IconProvider`, in `A2uiSurface` too. The first one that shows loads the drawings of every icon, and an app that only imports icons never downloads them. `IconProvider` is still there to serve them from your own sprite. `@culmen/icons` exports `loadIcons` and `loadedIcon`.

---
"@culmen/core": minor
"@culmen/solid": minor
---

`A2uiSurface` can draw Culmen's own components. Pass `culmenCatalogs` from `@culmen/solid/a2ui-catalog`, alone or beside the basic catalog, and give the agent the definition from `createA2uiCatalog`. Each component loads when a surface first shows it, and one inside another gets the context of its parent, so a group can control its members. `createA2uiRenderer` does the same for a component of your own that has a spec.

A spec's `data` can say that a value is a `url`, and whether the browser loads it.

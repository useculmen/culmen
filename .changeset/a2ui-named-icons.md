---
"@culmen/core": minor
"@culmen/solid": minor
---

A2UI Icon draws its named icons. `@culmen/core/adapters/a2ui` exports `a2uiIcons`, which maps each of the 54 icon names in the A2UI basic catalog onto a Culmen icon name, and `a2uiIcon(name)`, which returns the Culmen name or `undefined`. A2uiSurface renders a named icon as a decorative `Icon` from the sprite (load `@culmen/css/icon.css` and set the sprite with `IconProvider`), and still draws an `svgPath` icon inline.

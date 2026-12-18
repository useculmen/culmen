---
"@culmen/icons": minor
"@culmen/core": minor
"@culmen/css": minor
"@culmen/solid": minor
---

Add Icon and the `@culmen/icons` package. `@culmen/icons` exports 246 semantic icon names as `iconNames` and the `IconName` type, and ships `@culmen/icons/sprite.svg`, one sprite of Tabler Icons outline glyphs with a symbol per name (9.6 kB gzip). Icon's spec is `@culmen/core/specs/icon`, its stylesheet `@culmen/css/icon.css` sizes it to the text in three sizes and paints it with the text color, and `@culmen/solid/icon` exports `Icon` and `IconProvider`, which sets the sprite URL once. An Icon needs either a `label`, which makes it an image, or `decorative`, which hides it from assistive technology.

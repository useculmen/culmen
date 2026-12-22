# @culmen/icons

## 0.3.0

### Minor Changes

- 343f5b2: Add `files.svg`, a sprite of 78 full-color file type icons from Material Icon Theme, and `fileIcon(path)`, which picks one from a file's name.

## 0.2.0

### Minor Changes

- 83314c7: Add Icon and the `@culmen/icons` package. `@culmen/icons` exports 246 semantic icon names as `iconNames` and the `IconName` type, and ships `@culmen/icons/sprite.svg`, one sprite of Tabler Icons outline glyphs with a symbol per name (9.6 kB gzip). Icon's spec is `@culmen/core/specs/icon`, its stylesheet `@culmen/css/icon.css` sizes it to the text in three sizes and paints it with the text color, and `@culmen/solid/icon` exports `Icon` and `IconProvider`, which sets the sprite URL once. An Icon needs either a `label`, which makes it an image, or `decorative`, which hides it from assistive technology.

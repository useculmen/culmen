# @culmen/icons

## 0.8.0

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

### Minor Changes

- 0b6f582: `@culmen/icons/scenes` has twelve flat drawings for empty screens and similar moments, each named after its situation, such as `nothingYetScene`, `noResultsScene`, `errorScene` and `welcomeScene`. Each is a single import that holds no colors, so an app ships only the scenes it uses and its theme colors them.

## 0.4.0

### Minor Changes

- 03133c9: `@culmen/icons/file-types` exports the icon of each file type as its own import, so an app ships only those it uses. `fileTypePdfIcon` is the colored mark, and `fileTypePdfLineIcon` and `fileTypePdfFilledIcon` put it on a page.
- 1a28ac0: `Icon` draws file types too, so `FileIcon` and `FileIconProvider` are gone. Write `<Icon icon={fileTypeIcon("src/app.tsx")} decorative />`, with `fileTypeIcon` from `@culmen/icons`, and drop the imports of `@culmen/css/file-icon.css` and `@culmen/icons/files.svg`. The `culmen-file-icon` class and `--culmen-file-icon-size` are now `culmen-icon` and `--culmen-icon-size`.

  The 78 file types have Culmen's own drawings: a colored mark for lists, a line page, a filled page and two 3D pictures. `--culmen-icon-file` draws them all in one color. `fileTypeIcon` returns names such as `file-type-typescript`, and `fileTypes` lists the types in place of `fileIconNames`.

- 5c2d57f: Every icon also comes as a 3D picture, such as `@culmen/icons/3d/inbox.webp`, for empty states, onboarding and marketing. That one is straight, and `@culmen/icons/3d/inbox-tilted.webp` shows its side. Empty shows a picture in its media part at 8rem, without the tile behind it.
- 7579984: An icon given by its name, such as `icon="search"`, draws with no setup, in `A2uiSurface` too. The first one that shows loads the drawings of every icon, and an app that only imports icons never downloads them. `@culmen/icons` exports `loadIcon` and `loadedIcon`.
- 350957f: `createIconViewer` from `@culmen/icons/3d/viewer` draws a 3D icon that a person can turn by dragging or with the arrow keys, in five finishes or your own colors. It rests straight unless `view` says otherwise. `@culmen/icons/3d` exports the icons it takes. It needs `three`, which only apps that import the viewer download.
- e1bb1fd: Culmen draws its own icons: 320 in one style, each as a line and a filled drawing. `@culmen/icons` exports every icon as an import, such as `approvalIcon`, and `@culmen/icons/filled` the filled ones, so an app ships only the icons it uses. `sprite.svg` holds the line drawings, `filled.svg` the filled ones, and `@culmen/icons/meanings` says what each icon means and the words people search for.

  Names now say what an icon means. These changed:

  | Before            | Now             |
  | ----------------- | --------------- |
  | `adjustments`     | `adjust`        |
  | `award`           | `achievement`   |
  | `bolt`            | `instant`       |
  | `brain`           | `reasoning`     |
  | `briefcase`       | `business`      |
  | `brush`           | `theme`         |
  | `bulb`            | `idea`          |
  | `calendar-event`  | `calendar`      |
  | `cart`            | `bag`           |
  | `chart-bar`       | `chart`         |
  | `cpu`             | `processor`     |
  | `currency-dollar` | `dollar`        |
  | `file-text`       | `document`      |
  | `flame`           | `streak`        |
  | `hash`            | `channel`       |
  | `hourglass`       | `wait`          |
  | `id`              | `identity`      |
  | `list-check`      | `plan`          |
  | `messages`        | `conversation`  |
  | `notebook`        | `notes`         |
  | `percentage`      | `percent`       |
  | `phone`           | `call`          |
  | `plug`            | `integration`   |
  | `qrcode`          | `qr-code`       |
  | `reload`          | `refresh`       |
  | `robot`           | `agent`         |
  | `rocket`          | `launch`        |
  | `school`          | `education`     |
  | `shield`          | `protection`    |
  | `shield-check`    | `approval`      |
  | `smile`           | `reaction`      |
  | `sparkles`        | `generate`      |
  | `support`         | `help-center`   |
  | `tools`           | `tool`          |
  | `truck`           | `delivery`      |
  | `user`            | `person`        |
  | `user-add`        | `person-add`    |
  | `user-check`      | `person-check`  |
  | `user-remove`     | `person-remove` |
  | `users`           | `people`        |
  | `wand`            | `auto-fix`      |

  `fileIcon` and `FileIconName` are now `fileTypeIcon` and `FileTypeIconName`, because `fileIcon` is the icon of a file.

### Patch Changes

- bde4b3f: `fileTypeIcon` gives the plain page for a file whose name or extension is `constructor` or another name every object has.

## 0.3.0

### Minor Changes

- 343f5b2: Add `files.svg`, a sprite of 78 full-color file type icons from Material Icon Theme, and `fileIcon(path)`, which picks one from a file's name.

## 0.2.0

### Minor Changes

- 83314c7: Add Icon and the `@culmen/icons` package. `@culmen/icons` exports 246 semantic icon names as `iconNames` and the `IconName` type, and ships `@culmen/icons/sprite.svg`, one sprite of Tabler Icons outline glyphs with a symbol per name (9.6 kB gzip). Icon's spec is `@culmen/core/specs/icon`, its stylesheet `@culmen/css/icon.css` sizes it to the text in three sizes and paints it with the text color, and `@culmen/solid/icon` exports `Icon` and `IconProvider`, which sets the sprite URL once. An Icon needs either a `label`, which makes it an image, or `decorative`, which hides it from assistive technology.

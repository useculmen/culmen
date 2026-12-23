---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/icons": minor
"@culmen/solid": minor
---

`Icon` draws file types too, so `FileIcon` and `FileIconProvider` are gone. Write `<Icon icon={fileTypeIcon("src/app.tsx")} decorative />`, with `fileTypeIcon` from `@culmen/icons`, and drop the imports of `@culmen/css/file-icon.css` and `@culmen/icons/files.svg`. The `culmen-file-icon` class and `--culmen-file-icon-size` are now `culmen-icon` and `--culmen-icon-size`.

The 78 file types have Culmen's own drawings: a colored mark for lists, a line page, a filled page and two 3D pictures. `--culmen-icon-file` draws them all in one color. `fileTypeIcon` returns names such as `file-type-typescript`, and `fileTypes` lists the types in place of `fileTypeIconNames`.

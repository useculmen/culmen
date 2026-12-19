# @culmen/icons

The closed list of semantic icon names used by [Culmen](https://github.com/useculmen/culmen), and one SVG sprite that draws them. The glyphs come from [Tabler Icons](https://tabler.io/icons), whose MIT license ships as `dist/LICENSE-tabler`.

A second sprite, `files.svg`, draws full-color file type icons from [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme), whose MIT license ships as `dist/LICENSE-material-icon-theme`. Logos in it, such as Docker's or Python's, remain trademarks of their owners.

```sh
npm install @culmen/icons
```

```ts
import { iconNames, type IconName } from "@culmen/icons";
import sprite from "@culmen/icons/sprite.svg?url";
```

```ts
import { fileIcon } from "@culmen/icons";
import files from "@culmen/icons/files.svg?url";

fileIcon("src/app.test.ts");
```

Serve the sprite from your own origin and preload it. Each symbol's id is its name, so `<use href="/sprite.svg#close">` draws the close icon. The paths carry no paint, so the `culmen-icon` class in `@culmen/css/icon.css` sets the stroke, and the icon takes its color from the text.

`fileIcon` returns the id in `files.svg` for a file's name or path: an exact name such as `package.json` first, then the longest extension such as `test.ts`, and `file` when nothing matches.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

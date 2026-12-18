# @culmen/icons

The closed list of semantic icon names used by [Culmen](https://github.com/useculmen/culmen), and one SVG sprite that draws them. The glyphs come from [Tabler Icons](https://tabler.io/icons), whose MIT license ships as `dist/LICENSE-tabler`.

```sh
npm install @culmen/icons
```

```ts
import { iconNames, type IconName } from "@culmen/icons";
import sprite from "@culmen/icons/sprite.svg?url";
```

Serve the sprite from your own origin and preload it. Each symbol's id is its name, so `<use href="/sprite.svg#close">` draws the close icon. The paths carry no paint, so the `culmen-icon` class in `@culmen/css/icon.css` sets the stroke, and the icon takes its color from the text.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

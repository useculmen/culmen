# @culmen/tokens

Design tokens for [Culmen](https://github.com/useculmen/culmen) as CSS custom properties, with light and dark values.

```sh
npm install @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
```

`theme.css` holds the tokens and the Culmen cascade layers. `tokens.css` holds the custom properties alone.

Culmen components render inside an element with the `culmen` class, which follows the system color scheme. Put the class on `<html>` when Culmen styles the whole page, because the rest of the page keeps its own color scheme. Set `data-mode="light"` or `data-mode="dark"` on that element to fix its mode.

To theme Culmen, override `--culmen-*` properties on the `.culmen` root, or on `.culmen[data-mode]`. Declarations on `:root` do not reach inside it.

Everything that scrolls inside that element gets a slim scrollbar in the `--culmen-color-border-control` color. The page's own scrollbar keeps its full width. Set `scrollbar-width: auto` on an element to give it a full-width scrollbar.

```html
<html class="culmen" data-mode="dark">
```

## Tailwind CSS 4

A Tailwind app loads Culmen with one import, placed before Tailwind's own:

```css
@import "@culmen/tokens/tailwind.css";
@import "tailwindcss";
```

`tailwind.css` loads `theme.css` and maps the semantic and scale tokens into Tailwind's theme, so utilities resolve to Culmen tokens and follow the theme and mode of the nearest `.culmen` root. It also places the Culmen layers after Tailwind's `base` layer and before `utilities`, which is why it comes first: Preflight does not restyle Culmen components, and a utility class on a component wins.

| Tokens                                                                | Utilities                                                             |
| --------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `color.bg.*`, `color.fg.*`, `color.border.*`                          | `bg-surface`, `text-muted`, `border-control`                          |
| Other semantic colors                                                 | `bg-accent-bg`, `text-danger-text`, `ring-focus-ring`, `fill-chart-1` |
| `space.*`, `size.control.*`                                           | `p-4`, `gap-0.5`, `h-control-md`                                      |
| `radius.*`, `border.width.*`, `shadow.*`                              | `rounded-control`, `border-hairline`, `shadow-overlay`                |
| `font.family.*`, `font.size.*`, `font.weight.*`, `font.line-height.*` | `font-text`, `text-300`, `font-semibold`, `leading-tight`             |
| `duration.*`, `easing.*`                                              | `duration-fast`, `ease-standard`                                      |

Tailwind's own spacing scale and palette stay available. Primitive colors and the focus ring sizes are not mapped.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

# @culmen/tokens

Design tokens for [Culmen](https://github.com/useculmen/culmen) as CSS custom properties, with light and dark values.

```sh
npm install @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
```

`theme.css` holds the tokens, the Culmen cascade layers and Mona Sans, the typeface the tokens name. `tokens.css` holds the custom properties alone, and `contrast.css` holds their high contrast values.

Culmen components render inside an element with the `culmen` class, which follows the system color scheme. Put the class on `<html>` when Culmen styles the whole page, because the rest of the page keeps its own color scheme. Set `data-mode="light"` or `data-mode="dark"` on that element to fix its mode.

When the device asks for more contrast, that element takes high contrast colors, in light and dark mode. Text reaches 7:1 on every background, lines 3:1 and the edges of controls 4.5:1. Set `data-contrast="more"` on it to always use them, or `data-contrast="standard"` to never do so. An element with the `culmen` class inside another one needs its own `data-contrast`, as it does its own `data-mode`.

To change a single value, override its `--culmen-*` property on the `.culmen` root, or on `.culmen[data-mode]`. Declarations on `:root` do not reach inside it. Such a value also replaces the high contrast one, so set that too, on `.culmen[data-contrast="more"]`, and on `.culmen:not([data-contrast="standard"])` inside `@media (prefers-contrast: more)`. For a whole theme, use [`defineTheme`](#themes).

Everything that scrolls inside that element gets a slim scrollbar in the `--culmen-color-border-control` color. It has its full width when the device or `data-contrast` asks for more contrast. The page's own scrollbar always keeps its full width. Set `scrollbar-width: auto` on an element to give it a full-width scrollbar.

```html
<html class="culmen" data-mode="dark">
```

## Themes

`defineTheme` works out a theme for light and dark mode from a brand color. Text reaches a contrast of 4.5:1 on every background, and edges reach 3:1. It works out the high contrast colors as well.

```ts
import { defineTheme } from "@culmen/tokens/define-theme";

const { css, notes } = defineTheme({ accent: "#0f766e", ground: "#faf7f2", ink: "#1c1917" });
```

`css` holds the rules for `.culmen`. Write it to a file when you build the app, or into a `<style>` element, after `theme.css`. `notes` says what to know about the colors, such as an accent that is hard to see on the page.

| Option   | Sets                                                                                                     | Default             |
| -------- | -------------------------------------------------------------------------------------------------------- | ------------------- |
| `accent` | The brand color. In dark mode a dark one becomes lighter. Give `{ light, dark }` to choose both yourself | Required            |
| `ground` | The page in light mode. Its hue tints the grays of both modes                                            | Culmen's cool gray  |
| `ink`    | Main text in light mode                                                                                  | Culmen's near black |
| `radius` | `square`, `soft`, `default` or `round`                                                                   | Left as it is       |
| `fonts`  | The `text`, `heading` and `code` typefaces, as CSS font lists. Load the files yourself                   | Left as they are    |

Colors are written as `#0f766e`. A light mode button keeps the exact accent. In high contrast it takes a stronger shade when its text needs one to reach 7:1. When the accent is too pale to see on the page, edges, lines and focus rings use a darker shade of it, which is `--culmen-color-accent-border`. `defineTheme` throws an error when the ground is too dark for light mode, the ink is too pale, or the accent for dark mode is too dark. Danger, success, warning and chart colors stay the same in every theme.

Popups such as menus and dialogs take their colors from `--culmen-color-raised-*`. In dark mode they are lighter than a card. An app that overrides the `--culmen-color-bg-*` or `--culmen-color-border-default` properties by hand in dark mode sets the matching `--culmen-color-raised-*` too.

## Typeface

[Mona Sans](https://github.com/github/mona-sans) is Culmen's typeface for text and headings, and `theme.css` loads it. To use another one, override both font tokens. The browser then downloads no Mona Sans file:

```css
.culmen {
  --culmen-font-family-text: "Your Typeface", sans-serif;
  --culmen-font-family-heading: "Your Typeface", sans-serif;
}
```

Otherwise it fetches each file when the page first needs it:

| File                       | Size   | Fetched when the page shows                |
| -------------------------- | ------ | ------------------------------------------ |
| `mona-sans.woff2`          | 137 kB | Any text                                   |
| `mona-sans-italic.woff2`   | 281 kB | Italic text                                |
| `mona-sans-width.woff2`    | 308 kB | Text with a `font-stretch` other than 100% |
| `culmen-zero.woff2`        | 5 kB   | A zero                                     |
| `culmen-zero-italic.woff2` | 5 kB   | An italic zero                             |

Mona Sans draws its tabular zero with a slash, which belongs in codes and IDs and not in prices, dates or charts. So the font tokens name Culmen Zero first, a zero-only font made from Mona Sans whose tabular zero has no slash. Code keeps the code typeface and its own zero.

Every file holds the weights from 200 to 900 and an optical size axis, which the browser sets from the font size, so large text is drawn tighter and small text more open. The files cover languages written in the Latin alphabet, including Polish, Turkish and Vietnamese. Other scripts show in the system font.

Until the first file arrives, text shows in a copy of Arial that is scaled to take the same space, so the page does not jump. Preload that file in the document head to shorten the wait. In Vite:

```tsx
import font from "@culmen/tokens/fonts/mona-sans.woff2?url";

<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="" />;
```

`font-stretch` from 75% to 125% gives condensed or expanded text. `font-variant-alternates: styleset(distinct)` gives the capital I its bars and the small l its tail, so that codes and IDs are read correctly. OTPField sets it already.

### Build tools

Vite, webpack with css-loader, and Tailwind's Vite and PostCSS plugins copy or link the files without setup. Two tools need a step:

- **esbuild** stops with "No loader is configured" until it gets `--loader:.woff2=file`.
- **Tailwind's own command line** leaves the file addresses as they are. Copy `node_modules/@culmen/tokens/fonts/*.woff2` beside the stylesheet it writes.

## Tailwind CSS 4

A Tailwind app loads Culmen with one import, placed before Tailwind's own:

```css
@import "@culmen/tokens/tailwind.css";
@import "tailwindcss";
```

`tailwind.css` loads `theme.css` and maps the semantic and scale tokens into Tailwind's theme, so utilities resolve to Culmen tokens and follow the theme and mode of the nearest `.culmen` root. It also places the Culmen layers after Tailwind's `base` layer and before `utilities`, which is why it comes first: Preflight does not restyle Culmen components, and a utility class on a component wins.

| Tokens                                                                                         | Utilities                                                                 |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `color.bg.*`, `color.fg.*`, `color.border.*`                                                   | `bg-surface`, `text-muted`, `border-control`                              |
| Other semantic colors                                                                          | `bg-accent-bg`, `text-danger-text`, `ring-focus-ring`, `fill-chart-1`     |
| `space.*`, `size.control.*`                                                                    | `p-4`, `gap-0.5`, `h-control-md`                                          |
| `radius.*`, `border.width.*`, `shadow.*`                                                       | `rounded-control`, `border-hairline`, `shadow-overlay`                    |
| `font.family.*`, `font.size.*`, `font.weight.*`, `font.letter-spacing.*`, `font.line-height.*` | `font-text`, `text-300`, `font-semibold`, `tracking-600`, `leading-tight` |
| `duration.*`, `easing.*`                                                                       | `duration-fast`, `ease-standard`                                          |

Tailwind's own spacing scale and palette stay available. Primitive colors and the focus ring sizes are not mapped.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE), except the files in `fonts`. The `mona-sans` files are unmodified from [github/mona-sans](https://github.com/github/mona-sans) at commit `4bc6ba8`. The `culmen-zero` files are made from them: they keep only the zero, and the slash is taken out of the tabular one. All are under the [SIL Open Font License 1.1](https://github.com/useculmen/culmen/blob/main/packages/tokens/fonts/OFL.txt), which reserves the name Mona Sans.

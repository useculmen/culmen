# @culmen/tokens

Design tokens for [Culmen](https://github.com/useculmen/culmen) as CSS custom properties, with light and dark values.

```sh
npm install @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
```

`theme.css` holds the tokens, the Culmen cascade layers and Mona Sans, the typeface the tokens name. `tokens.css` holds the custom properties alone.

Culmen components render inside an element with the `culmen` class, which follows the system color scheme. Put the class on `<html>` when Culmen styles the whole page, because the rest of the page keeps its own color scheme. Set `data-mode="light"` or `data-mode="dark"` on that element to fix its mode.

To theme Culmen, override `--culmen-*` properties on the `.culmen` root, or on `.culmen[data-mode]`. Declarations on `:root` do not reach inside it.

Everything that scrolls inside that element gets a slim scrollbar in the `--culmen-color-border-control` color. The page's own scrollbar keeps its full width. Set `scrollbar-width: auto` on an element to give it a full-width scrollbar.

```html
<html class="culmen" data-mode="dark">
```

## Typeface

[Mona Sans](https://github.com/github/mona-sans) is Culmen's typeface for text and headings, and `theme.css` loads it. To use another one, override both font tokens. The browser then downloads no Mona Sans file:

```css
.culmen {
  --culmen-font-family-text: "Your Typeface", sans-serif;
  --culmen-font-family-heading: "Your Typeface", sans-serif;
}
```

Otherwise it fetches each file when the page first needs it:

| File                     | Size   | Fetched when the page shows                |
| ------------------------ | ------ | ------------------------------------------ |
| `mona-sans.woff2`        | 137 kB | Any text                                   |
| `mona-sans-italic.woff2` | 281 kB | Italic text                                |
| `mona-sans-width.woff2`  | 308 kB | Text with a `font-stretch` other than 100% |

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

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE), except the files in `fonts`. Those are unmodified from [github/mona-sans](https://github.com/github/mona-sans) at commit `4bc6ba8`, under the [SIL Open Font License 1.1](https://github.com/useculmen/culmen/blob/main/packages/tokens/fonts/LICENSE), which reserves the name Mona Sans.

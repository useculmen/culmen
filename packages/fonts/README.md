# @culmen/fonts

[Mona Sans](https://github.com/github/mona-sans), the typeface that [Culmen](https://github.com/useculmen/culmen)'s tokens name for text and headings.

```sh
npm install @culmen/fonts
```

```css
@import "@culmen/fonts/mona-sans.css";
```

Without this package, Culmen shows the system font. To use a typeface of your own, leave it out and override `--culmen-font-family-text` and `--culmen-font-family-heading` on the `.culmen` root.

## What a page downloads

The browser fetches a file only when the page uses it.

| File                     | Size   | Fetched when the page shows                |
| ------------------------ | ------ | ------------------------------------------ |
| `mona-sans.woff2`        | 137 kB | Any text                                   |
| `mona-sans-italic.woff2` | 281 kB | Italic text                                |
| `mona-sans-width.woff2`  | 308 kB | Text with a `font-stretch` other than 100% |

Every file holds the weights from 200 to 900 and an optical size axis, which the browser sets from the font size, so large text is drawn tighter and small text more open.

Until the first file arrives, text shows in a copy of Arial that is scaled to take the same space, so the page does not jump. Preload that file in the document head to shorten the wait. In Vite:

```tsx
import font from "@culmen/fonts/files/mona-sans.woff2?url";

<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="" />;
```

## Width

Set `font-stretch` from 75% to 125% for condensed or expanded text, such as a wide heading:

```css
.culmen-heading {
  font-stretch: 112%;
}
```

## Letters that look alike

`font-variant-alternates: styleset(distinct)` gives the capital I its bars and the small l its tail, so that codes and IDs are read correctly. OTPField sets it already.

## Languages

The files cover languages written in the Latin alphabet, including Polish, Turkish and Vietnamese. Other scripts show in the system font.

## License

The fonts are unmodified files from [github/mona-sans](https://github.com/github/mona-sans) at commit `4bc6ba8`, under the [SIL Open Font License 1.1](https://github.com/useculmen/culmen/blob/main/packages/fonts/LICENSE), which reserves the name Mona Sans.

# @culmen/tokens

## 0.8.0

No changes in this release.

## 0.7.0

### Minor Changes

- a6d73fe: A `.culmen` root shows high contrast colors, in light and dark mode, when the device asks for more contrast. Text reaches 7:1 on every background and lines reach 3:1. Set `data-contrast="more"` on the root to always use them or `data-contrast="standard"` to never do so. An app that overrides a color by hand sets its high contrast value too. `defineTheme` works both out. An app that loads `tokens.css` alone adds `@culmen/tokens/contrast.css`. The filled part of Slider, RangeSlider, Rating and AudioClip takes `--culmen-color-accent-filled`, which is the text color in high contrast. An invalid slider takes `--culmen-color-danger-filled`.

### Patch Changes

- a7304c8: Safari's engine downloads the small Mona Sans file for text of normal width, and not the larger one for other widths.
- f031f04: Numbers in tables, charts, calendars and prices have zeros without a slash and keep tabular figures. The font tokens name Culmen Zero, a zero-only font made from Mona Sans, before Mona Sans.
- 604fcdf: The tokens package carries the MIT license beside the font's own license, and the framework packages leave out files that only their tests use.

## 0.6.0

### Minor Changes

- fde038d: The letters of large headings sit slightly closer together in Heading, Prose, Markdown and A2uiSurface. New tokens, `--culmen-font-letter-spacing-600`, `-700` and `-800`, go with the three font sizes of the same name.
- 91ff13b: Add `defineTheme` in `@culmen/tokens/define-theme`, which works out a readable theme for light and dark mode from a brand color.
- 1e9825f: Add `--culmen-color-raised-*` for popups, which are lighter than a card in dark mode, and `--culmen-color-accent-border` for edges, lines and dots in the accent color. The focus ring follows it. In dark mode `--culmen-color-bg-pressed` is a little darker, so a border on it shows.

## 0.5.0

### Minor Changes

- f9401e8: Every control that has a hover color now has a pressed color too, from the new `--culmen-color-bg-pressed` token. On a touch screen it takes the place of the browser's tap flash.
- 807e259: Warnings are a warmer yellow in light mode, with a clearer orange for their edges and icons.

## 0.4.0

### Minor Changes

- c7be878: Every component that takes an icon accepts a name or an icon imported from `@culmen/icons`. `Icon` takes it as `icon`, which replaces `name`. `twoTone` colors the part that carries the meaning, and `animated` plays the icon's motion once on hover and keyboard focus, over the new `duration.icon` token.
- 363a51d: Two larger spacing steps, `--culmen-space-16` (4rem) and `--culmen-space-20` (5rem), for space between page sections. The `gap` of Stack and Grid now takes every whole step from 0 to 20. No existing value changes.
- 32a93df: Long words, such as email addresses, now wrap inside a `.culmen` root instead of running past the edge of a phone screen. Suggestions wrap onto more lines when their text is wider than the space.
- 10f72b3: `@culmen/tokens/theme.css` now loads Mona Sans, the typeface the tokens name, so Culmen looks the same everywhere with no font setup. Large text is drawn tighter, italics and other widths download only when a page uses them, and text keeps its place while the font loads. OtpField tells a capital I from a small l.

  To keep another typeface, override `--culmen-font-family-text` and `--culmen-font-family-heading`, and the browser downloads no Mona Sans file. A build that runs esbuild directly needs `--loader:.woff2=file`.

- 046076f: Everything that scrolls inside a `.culmen` root now has a slim scrollbar in the theme's colors, with no visible track.

### Patch Changes

- 98f68ea: Component summaries are short, so the docs index and search results are quicker to read. A spec can list the finer points of how a component behaves in `behavior`, and its docs page shows them under Behavior.

## 0.3.0

### Minor Changes

- 007c707: Spinner and Skeleton stay invisible for the first 300 ms, set by the new `--culmen-duration-loader-delay` token, so a short wait shows no flicker. `createLoading` in `@culmen/solid/loading` keeps a loader that has appeared on screen for at least 300 ms. The `culmen` skill says when to use it.
- 23aead8: Add `@culmen/tokens/tailwind.css`, an optional entry for Tailwind CSS 4 apps. Imported before `tailwindcss`, it loads the theme, maps the semantic and scale tokens into Tailwind's theme so utilities such as `bg-surface`, `p-4` and `rounded-control` resolve to Culmen tokens, and orders the Culmen layers between Tailwind's `base` and `utilities`.
- f5769c7: Control sizes are smaller: `sm` is 2rem, `md` is 2.25rem and `lg` is 2.5rem. Buttons, toggles and icon buttons keep a 2.75rem hit area on a coarse pointer.
- cc587d7: Add `color.danger.bg-hover`, the hover fill of a solid danger control.

### Patch Changes

- 44f8470: The skill, `llms.txt`, the component pages and the package READMEs now say to put the `culmen` class on `<html>` and to wrap the app in `IconProvider`.

## 0.2.0

### Minor Changes

- 5b3819c: Add Chart: bar, line and area charts, grouped or stacked, drawn as SVG with a legend, a tooltip that follows the pointer and the arrow keys, a live announcement and a data table. Geometry is framework-free in `@culmen/core/chart` on d3-scale and d3-shape; colors are the new `--culmen-color-chart-1` to `-6` tokens. The spec is `@culmen/core/specs/chart`, the stylesheet `@culmen/css/chart.css`, and the Solid component `@culmen/solid/chart`.
- 00cbb5f: Buttons and toggles reach a 44px touch target on touch screens without changing their size on screen. On a coarse pointer, an invisible hit area grows each one to at least `--culmen-size-target` (2.75rem), the new token, so small and compact controls are still easy to tap.
- 4b87424: Add enter and exit motion to overlays. New tokens name the motion by its job, with a faster exit than enter: `--culmen-duration-popup` (150ms) and `--culmen-duration-popup-exit` (120ms), `--culmen-duration-overlay` (200ms) and `--culmen-duration-overlay-exit` (150ms), and `--culmen-easing-exit`. Popover, Hover Card, Tooltip, Menu and the Select, Combobox and Date Picker lists fade and scale from their anchor. Dialog, Alert Dialog and Command Palette fade and scale with their backdrop, and Drawer slides in from its side. With reduced motion, overlays only fade.

## 0.1.0

### Minor Changes

- e0685ed: Add `color.border.control` for form control boundaries in light and dark mode.
- d9d71e0: Add the Meridian design tokens as CSS custom properties, with light and dark values through `light-dark()`, and a theme stylesheet that sets the cascade layer order and the `data-mode` attribute.
- 6e055db: Add `color.backdrop` for modal backdrops, `color.shadow`, and `shadow.overlay` for floating surfaces, in light and dark mode.
- fb0ea22: Add `color.danger`, `color.success` and `color.warning`, each with `bg`, `fg`, `subtle`, `text` and `border` in light and dark mode, on new red, green and amber scales.
- 49e3809: Scope the theme to a `.culmen` root. Token custom properties stay on `:root`, while `color-scheme` and the `data-mode` switch now apply only on an element with the `culmen` class, so importing the theme no longer changes the color scheme of the rest of the page.

### Patch Changes

- f6d2e7a: Add `--culmen-duration-loop` for repeating motion such as spinners.
- 406089e: Declare token custom properties on each `.culmen` root as well as `:root`. Bundlers that lower `light-dark()` for older browsers, such as Vite with its default target, now keep every color instead of resolving them to nothing.

# @culmen/tokens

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

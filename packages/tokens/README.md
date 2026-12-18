# @culmen/tokens

Design tokens for [Culmen](https://github.com/useculmen/culmen) as CSS custom properties, with light and dark values.

```sh
npm install @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
```

`theme.css` declares the Culmen cascade layers and loads every token on `:root` and again on each `.culmen` root, so bundlers that lower `light-dark()` for older browsers still resolve the colors. To theme Culmen, override `--culmen-*` properties on the `.culmen` root, or on `.culmen[data-mode]`, because declarations on `:root` do not reach inside it. Culmen components render inside an element with the `culmen` class, which follows the system color scheme. Set `data-mode="light"` or `data-mode="dark"` on that element to fix its mode. The rest of the page keeps its own color scheme. `tokens.css` holds the custom properties alone.

```html
<body class="culmen" data-mode="dark">
```

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

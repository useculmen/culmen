# @culmen/tokens

Design tokens for [Culmen](https://github.com/useculmen/culmen) as CSS custom properties, with light and dark values.

```sh
npm install @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
```

`theme.css` declares the Culmen cascade layers and loads every token on `:root`. Culmen components render inside an element with the `culmen` class, which follows the system color scheme. Set `data-mode="light"` or `data-mode="dark"` on that element to fix its mode. The rest of the page keeps its own color scheme. `tokens.css` holds the custom properties alone.

```html
<body class="culmen" data-mode="dark">
```

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

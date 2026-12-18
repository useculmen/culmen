# @culmen/tokens

Design tokens for [Culmen](https://github.com/useculmen/culmen) as CSS custom properties, with light and dark values.

```sh
npm install @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
```

`theme.css` declares the Culmen cascade layers, loads every token on `:root`, and follows the system color scheme. Set `data-mode="light"` or `data-mode="dark"` on any element to fix the mode for that subtree. `tokens.css` holds the custom properties alone.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

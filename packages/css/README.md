# @culmen/css

Component stylesheets for [Culmen](https://github.com/useculmen/culmen) that work with any framework or with plain HTML.

```sh
npm install @culmen/css @culmen/tokens
```

```css
@import "@culmen/tokens/theme.css";
@import "@culmen/css/button.css";
```

```html
<html class="culmen">
  <body>
    <button class="culmen-button" data-variant="outline" data-size="sm">Save</button>
  </body>
</html>
```

Each component is styled through a class and its `data-*` attributes, listed in the component's spec in `@culmen/core`. A stylesheet imports the stylesheets of the components it renders, so one import per component is enough.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

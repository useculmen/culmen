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

Dialog, AlertDialog, Drawer and Popover also work without a script, through the browser's own `<dialog>` and `popover`. Each component's page on [ui.veksh.com](https://ui.veksh.com) has the markup to copy.

```html
<button class="culmen-button" type="button" command="show-modal" commandfor="share">Share</button>
<dialog class="culmen-dialog" id="share" closedby="any" aria-labelledby="share-title">
  <h2 class="culmen-dialog__title" id="share-title">Share link</h2>
</dialog>
```

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

# @culmen/solid

Styled, accessible [SolidJS 2](https://www.solidjs.com) components from [Culmen](https://github.com/useculmen/culmen).

```sh
npm install @culmen/solid @culmen/css @culmen/tokens solid-js @solidjs/web
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/solid/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

Render components inside an element with the `culmen` class, such as `<body class="culmen">`. Each component has its own entry point. Import its stylesheet from `@culmen/css` once in your app. A stylesheet imports the stylesheets of the components it renders, so `date-picker.css` alone styles the calendar and field inside it. Bundlers that read the `solid` export condition compile the JSX source themselves, and others receive a hydratable build.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

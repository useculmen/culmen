# Culmen for SolidJS 2

## Setup

- Install `@culmen/solid`, `@culmen/css`, `@culmen/tokens`, `@culmen/icons`, `@culmen/core`, `solid-js` and `@solidjs/web`.
- With Vite, set `optimizeDeps: { exclude: ["@ui-sdk/core"] }` in the config. Without it the development server loads two copies, and overlays stop working together.
- To let people switch between light and dark, wrap the app in `ThemeProvider` from `@culmen/solid/theme` and call `setMode` from `useTheme()`. It sets `data-mode` and remembers the choice. When a server renders the page, also run `themeScript()` from `@culmen/core` as an inline script in `<head>`. Otherwise the page flashes in the wrong mode.
- To use TanStack Form, install `@tanstack/form-core` and take `createForm`, `createField` and `useStore` from `@culmen/solid/tanstack-form`. `fieldProps(field())` from `@culmen/core/adapters/tanstack-form` gives a component its value, name and error, `checkedProps(field())` gives a Checkbox or Switch its name and state, and `formErrors` gives the errors of an ErrorSummary.

## Blocks

The docs index of `@culmen/solid` ends with the blocks. A block is a whole page, such as a chat or an inbox. For a page like one of them, start from the components that block names.

## Rules

- Solid 2 may be newer than your training data. Write Solid 2, not Solid 1 or React: read props without destructuring, and call `flush()` before you read the DOM in tests.
- Read a store from `@culmen/core`, such as staged changes, with `createStoreSignal(changes.subscribe, () => changes.changes())` from `@culmen/solid/store-signal`. It follows the store and stops with the component.
- Show a loader with `createLoading(pending)` from `@culmen/solid/loading`. Spinner and Skeleton appear after 300 ms, and it keeps one that has appeared on screen for at least 300 ms.

## Deep links

Without a router, use `createUrlState` from `@culmen/solid/url-state` with a codec from `@culmen/core/url-state`:

```tsx
import { urlText } from "@culmen/core/url-state";
import { createUrlState } from "@culmen/solid/url-state";

const [tab, setTab] = createUrlState("tab", urlText("account"), { history: "push" });

<Tabs.Root value={tab()} onValueChange={setTab}>
  …
</Tabs.Root>;
```

For a link that changes such state, spread the third value: `const [page, setPage, linkTo] = createUrlState(…)`, then `<a {...linkTo("team")}>`. A press changes the page without a reload, and opening the link in a new tab still works.

Use `history: "push"` for state that Back should undo, such as a tab or a page. Keep the default `"replace"` for text typed into a field.

To remember a setting on this device instead, such as a collapsed sidebar, hidden columns or a page size, pass `source: browserStorage("my-app")` from `@culmen/core/url-state`. Give one app one storage key: each setting is a param in it.

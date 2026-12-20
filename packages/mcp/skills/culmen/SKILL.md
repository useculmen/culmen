---
name: culmen
description: Build SolidJS 2 interfaces with Culmen components, tokens and CSS. Use when a project depends on @culmen/solid, @culmen/css or @culmen/tokens, or when asked to build UI with Culmen.
---

# Building with Culmen

Culmen is a SolidJS 2 component library. Its tokens, CSS and component specs are framework-free, and each component has its own entry point and stylesheet.

## Setup

1. Install `@culmen/solid`, `@culmen/css`, `@culmen/tokens`, `solid-js` and `@solidjs/web`. Add `@culmen/icons` for `Icon`.
2. Import `@culmen/tokens/theme.css` once, at the app entry.
3. Import the stylesheet of each component you use: `@culmen/css/<name>.css`. A stylesheet already imports the stylesheets of the components it renders.
4. Render the app inside an element with the `culmen` class. Set `data-mode="light"` or `data-mode="dark"` on it to fix the mode; without it, the root follows the system.
5. Import each component from its own entry: `import { Button } from "@culmen/solid/button"`.

## Rules

- Pick components by their spec. Every component's `useWhen` and `doNotUseWhen` say when it fits. Read them before choosing between similar components, such as Dialog, Drawer and Popover.
- Pass only the values a spec lists for a prop. A prop not in the spec goes through to the rendered element.
- Style with tokens. Use `--culmen-*` custom properties instead of raw colors, sizes or durations, and override them on the `.culmen` root, not on `:root`.
- Keep the anatomy. Put each part inside its root, as the spec's parts and markup show.
- Write Solid 2, not Solid 1 or React: read props without destructuring, and call `flush()` before you read the DOM in tests.
- Every label, name and status must be text. Never use color alone to carry meaning.

## Deep links

Components never read or write the URL. To deep-link a component's state, bind its state props, the prop, its `default…` prop and its `on…Change` callback, to your router's search params.

Without a router, use `createUrlState` from `@culmen/solid/url-state` with a codec from `@culmen/core/url-state`:

```tsx
import { urlText } from "@culmen/core/url-state";
import { createUrlState } from "@culmen/solid/url-state";

const [tab, setTab] = createUrlState("tab", urlText("account"), { history: "push" });

<Tabs.Root value={tab()} onValueChange={setTab}>
  …
</Tabs.Root>;
```

Use `history: "push"` for state that Back should undo, such as a tab or a page. Keep the default `"replace"` for text typed into a field.

## With the MCP server

Run `npx @culmen/mcp` as a stdio MCP server. Work in this order:

1. `search_components` with one query for each part of the screen.
2. `compare_components` when two or more results could fit.
3. `get_component` with no sections to see the outline, then only the sections you need.
4. `check_plan` on the planned tree of components and props before you write code, and fix every error.
5. `get_tokens` for the custom properties to theme or style with.

## Without the MCP server

Read the docs that ship in `@culmen/solid`, which match the installed version: `node_modules/@culmen/solid/docs/llms.txt` is the index, and `node_modules/@culmen/solid/docs/components/<name>.md` is one component. The docs site serves the same files, and its `llms-full.txt` holds every page.

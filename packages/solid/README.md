# @culmen/solid

Styled, accessible [SolidJS 2](https://www.solidjs.com) components from [Culmen](https://github.com/useculmen/culmen).

```sh
npm install @culmen/solid @culmen/css @culmen/tokens @culmen/icons solid-js @solidjs/web
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/solid/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

Render components inside an element with the `culmen` class. Put it on `<html>`, so that the page behind the components follows the color mode too. Each component has its own entry point. Import its stylesheet from `@culmen/css` once in your app. A stylesheet imports those of the components it renders, so `date-picker.css` alone styles the calendar and field inside it. Bundlers that read the `solid` export condition compile the JSX source themselves, and others receive a hydratable build.

## Icons

Many components draw icons, such as Alert, Calendar, Dialog, Menu and Toast. They show blank spaces until the app is inside `IconProvider`, which takes the URL of the sprite. Add it once, near the root.

```tsx
import sprite from "@culmen/icons/sprite.svg?url";
import { IconProvider } from "@culmen/solid/icon";

<IconProvider sprite={sprite}>
  <App />
</IconProvider>;
```

An icon can also be imported, which needs no provider and ships only that icon. Every component that takes an icon accepts a name or an import.

```tsx
import { approvalIcon } from "@culmen/icons";
import { Button } from "@culmen/solid/button";

<Button startIcon={approvalIcon}>Allow</Button>;
```

## Coding agents

This package ships docs that match the installed version, and a skill.

- `docs/llms.txt` lists every component, and `docs/components/<name>.md` describes one: when to use it, its props, parts, markup and CSS variables.
- `skills/culmen/SKILL.md` holds the setup steps and the rules. pnpm, `npx skills sync` and TanStack Intent can link it for your agent.

A skill loads only when the agent chooses it, so also add this pointer to your project's `AGENTS.md` or `CLAUDE.md`:

```md
## Culmen

Culmen and Solid 2 may be newer than your training data. Before you write code that uses `@culmen/*`, read `node_modules/@culmen/solid/docs/llms.txt`, then the page in `node_modules/@culmen/solid/docs/components/` for each component you use.
```

`npx -y @culmen/mcp` runs an MCP server over the same docs.

## Language

Every built-in string, including accessible names, comes from a typed message catalog in `@culmen/core`. Wrap your app in `LocaleProvider` to set the locale for numbers and plurals and to replace any message. A label prop on a component still wins over the provider.

```tsx
import { LocaleProvider } from "@culmen/solid/locale";

<LocaleProvider locale="de-DE" messages={{ "codeBlock.copy": "Kopieren" }}>
  <App />
</LocaleProvider>;
```

## Color mode

`ThemeProvider` keeps the color mode on `<html>`, stores the person's choice and follows the system setting. Run `themeScript()` from `@culmen/core` inline in `<head>` so the stored mode applies before first paint.

```tsx
import { themeScript } from "@culmen/core";
import { ThemeProvider, useTheme } from "@culmen/solid/theme";

<script nonce={nonce}>{themeScript()}</script>;

<ThemeProvider defaultMode="system">
  <App />
</ThemeProvider>;

const { mode, resolvedMode, setMode } = useTheme();
```

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

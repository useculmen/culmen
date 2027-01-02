# @culmen/react

Styled, accessible React components from [Culmen](https://github.com/useculmen/culmen). It has every component of `@culmen/solid`, for React 19.3 and later. Browse them at [ui.veksh.com/react](https://ui.veksh.com/react/).

```sh
npm install @culmen/react @culmen/css @culmen/tokens @culmen/icons @culmen/core react react-dom
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/react/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

Render components inside an element with the `culmen` class, best on `<html>`. Each component has its own entry point and its own stylesheet.

## Coding agents

This package ships docs that match the installed version, and a skill. `docs/llms.txt` lists every component that React has, each with a page that says when to use it and shows an example. `skills/culmen/SKILL.md` holds the rules for building with Culmen. To make your agent read them, add this to your project's `AGENTS.md` or `CLAUDE.md`:

```md
## Culmen

Culmen may be newer than your training data. Before you write code that uses `@culmen/*`, read `node_modules/@culmen/react/docs/llms.txt`, then the page in `node_modules/@culmen/react/docs/components/` for each component you use.
```

## Agents that use the page

An agent can read and operate the controls of your app, and the person can review and undo what it did. [The README of `@culmen/core`](https://github.com/useculmen/culmen/blob/main/packages/core/README.md#agents-that-use-the-page) shows how.

## Router links

`Link` and `ButtonLink` render an `<a>` and pass every other prop to it, so a router can wrap them. With TanStack Router:

```tsx
import { createLink } from "@tanstack/react-router";
import { ButtonLink } from "@culmen/react/button-link";

const RouterButtonLink = createLink(ButtonLink);

<RouterButtonLink to="/projects/new">New project</RouterButtonLink>;
```

## Color mode

`ThemeProvider` keeps the color mode on `<html>`, stores the person's choice and follows the system setting. When a server renders the page, run `themeScript()` from `@culmen/core` inline in `<head>` so the stored mode applies before first paint. The script changes `<html>` before React starts, so that element needs `suppressHydrationWarning`.

```tsx
import { themeScript } from "@culmen/core";
import { ThemeProvider, useTheme } from "@culmen/react/theme";

<html className="culmen" suppressHydrationWarning>
  <head>
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript() }} />
  </head>
  <body>
    <ThemeProvider defaultMode="system">
      <App />
    </ThemeProvider>
  </body>
</html>;

const { mode, resolvedMode, setMode } = useTheme();
```

## Content security policy

The behavior layer adds a few style rules to the page. A policy without `'unsafe-inline'` in `style-src` blocks them, so tell it how to add them with one tag in `<head>`:

```html
<meta property="csp-nonce" />
```

The rules then arrive as constructed style sheets, which no policy blocks. If your policy has a nonce for styles, put it in the tag: `<meta property="csp-nonce" nonce="…" />`. Some components need `style-src-attr 'unsafe-inline'` too when a server renders them, such as Slider, Avatar and Tree, because their HTML carries `style` attributes until the page hydrates.

## Popups of another library

While you move an app to Culmen, a Culmen popup can end up inside a dialog of another library, or the other way around. The two do not know about each other, so each case needs one change in your wrapper of the other library. The examples use Base UI.

**A Culmen popup inside another dialog.** One press of Escape closes both. Let the outer dialog skip an Escape that belongs to a popup inside it:

```tsx
const [open, setOpen] = useState(false);

<Dialog.Root
  open={open}
  onOpenChange={(next, details) => {
    const from = details.event.target;
    if (
      details.reason === "escape-key" &&
      from instanceof Element &&
      from.closest('[popover], [aria-expanded="true"]')
    ) {
      details.cancel();
      details.allowPropagation();
      return;
    }
    setOpen(next);
  }}
>
```

**Another library's popup inside a Culmen dialog.** The popup opens under the dialog, so nobody can press it. Draw it inside the dialog instead of at the end of the page:

```tsx
const [container, setContainer] = useState<HTMLElement | null>(null);

<div ref={setContainer}>
  <Menu.Root>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal container={container}>…</Menu.Portal>
  </Menu.Root>
</div>;
```

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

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

Components draw their own icons with no setup. Every component that takes an icon accepts one imported from `@culmen/icons`, and an app ships only the icons it imports.

```tsx
import { approvalIcon } from "@culmen/icons";
import { Button } from "@culmen/solid/button";

<Button startIcon={approvalIcon}>Allow</Button>;
```

When a name is known only at run time, such as in screens that an agent makes, give the name: `<Icon icon="approval" decorative />`. The first one that shows loads the drawings of every icon, about 26 kB with gzip. To have them there from the start, such as in a page rendered on the server, serve the sprite from your own origin and wrap the app in `IconProvider` once.

```tsx
import sprite from "@culmen/icons/sprite.svg?url";
import { IconProvider } from "@culmen/solid/icon";

<IconProvider sprite={sprite}>
  <App />
</IconProvider>;
```

For a file's type, ask `fileTypeIcon` for the icon by the file's name or path. It draws a colored mark, and `"line"` or `"solid"` as the second argument puts the mark on a page.

```tsx
import { fileTypeIcon } from "@culmen/icons";
import { Icon } from "@culmen/solid/icon";

<Icon icon={fileTypeIcon("src/app.tsx")} decorative />;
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

## Agents that use the page

`@culmen/core/engines/bridge` lets an agent read and operate the controls on the page: Culmen's own, and native buttons, checkboxes, sliders, selects, text, date and time fields. Create the operator in the browser once the app has rendered, and route your model's tool calls to it.

```ts
import { createOperator } from "@culmen/core/engines/bridge";

const operator = createOperator({
  allow: (step) => (step.confirm ? askPerson(step) : true),
});
const planner = operator.agent({ id: "planner", name: "Planner" });

await planner.act({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }] });
```

- `planner.tools` describes `snapshot`, `query` and `act` for your model. The spec of each control lists its actions.
- Each change of a value goes through the same `on…Change` callback as a click, with `source: "agent"` and the agent's id, and can be refused. Opening or closing a dialog, popover or menu carries the source but not the id.
- `operator.changes` holds what the agents changed. `undo(ids)` puts values back and leaves alone what the person changed since. Passwords and one-time codes are never recorded, so they cannot be undone.
- Submitting or resetting a form and pressing a danger button wait for `allow`. Without it they are refused. An approval no longer counts when the wording of the control changes, or when another agent changes the same form, while the person decides. While `allow` runs, read the page with `planner.snapshot()`: `query` and `act` wait until the step is decided. Mark any other control that needs the person with `data-agent-confirm="What it does"`.
- `AgentPresence` draws a frame around the control each agent is using. Subscribe to `operator.presence` and pass it `operator.presence.current()`.
- `ChangeReview` lists the changes for the person to keep or undo. Subscribe to `operator.changes` and pass it `operator.changes.changes()`.
- `ApprovalRequest`, `ChangeReview` and `Question` are hidden from agents, so an agent cannot answer for the person. Put `data-agent-hidden` on any approval UI of your own.

With Vite, add `optimizeDeps: { exclude: ["@ui-sdk/core"] }` to the config, so the page loads one copy of it.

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

# @culmen/solid

Styled, accessible [SolidJS 2](https://www.solidjs.com) components from [Culmen](https://github.com/useculmen/culmen).

```sh
npm install @culmen/solid @culmen/css @culmen/tokens @culmen/icons @culmen/core solid-js @solidjs/web
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/solid/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

Render components inside an element with the `culmen` class. Put it on `<html>`, so that the page behind the components follows the color mode too. Each component has its own entry point. Import its stylesheet from `@culmen/css` once in your app. A stylesheet imports those of the components it renders, so `date-picker.css` alone styles the calendar and field inside it. Bundlers that read the `solid` export condition compile the JSX source themselves, and others receive a hydratable build.

With Vite, also add this to its config. Without it, the development server loads two copies of UI SDK, and overlays stop working together.

```ts
optimizeDeps: { exclude: ["@ui-sdk/core"] },
```

## Icons

Components draw their own icons with no setup. Every component that takes an icon accepts one imported from `@culmen/icons`, and an app ships only the icons it imports.

```tsx
import { approvalIcon } from "@culmen/icons";
import { Button } from "@culmen/solid/button";

<Button startIcon={approvalIcon}>Allow</Button>;
```

When a name is known only at run time, such as in screens that an agent makes, give the name: `<Icon icon="approval" decorative />`. The first one that shows loads the drawings of every icon, about 26 kB with gzip, and the icon keeps its space until then. To load them ahead, call `loadIcon("approval")` when the app starts. A page rendered on the server shows imported icons at once and named ones after it loads.

For a file's type, ask `fileTypeIcon` for the icon by the file's name or path. It draws a colored mark, and `"line"` or `"filled"` as the second argument puts the mark on a page.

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

`@culmen/core/engines/bridge` lets an agent read and operate the controls on the page: Culmen's own, and native buttons, checkboxes, sliders, selects, text, date and time fields. Create the operator in the browser once the app has rendered, and give your model the tools it returns.

```ts
import { createOperator, defineAction } from "@culmen/core/engines/bridge";

const operator = createOperator({
  allow: (step) => (step.confirm ? askPerson(step) : true),
});
const planner = operator.agent({ id: "planner", name: "Planner" });

const tools = planner.tools();
const press = tools.find(({ name }) => name === "press")!;
await press.run({ control: "Add project" });
```

- Each tool has a `name`, a `description`, an `inputSchema`, an `effect` of `read`, `change` or `consequential`, and `run(input, { signal })`. `run` never throws: it returns `{ ok: true }` with the result, or `{ ok: false, error }`.
- Four tools work on every screen: `readScreen`, `setControls`, `press` and `pressConsequential`. `planner.snapshot()`, `query()` and `act()` do the same from your own code.
- `operator.offer` adds what your app can do as a whole, so an agent needs one call and not one for each control. It returns a function that takes the actions away. `operator.onOffersChange` says when the list changed.

```ts
const withdraw = operator.offer({
  renameProject: defineAction(
    {
      summary: "Rename the project",
      inputs: { title: { type: "string", required: true, holds: "The new title" } },
      effect: "change",
    },
    ({ title }, { change }) =>
      change({ key: "title", label: "Project name", read: project.title, write: setTitle }, title),
  ),
});
```

- Pass every change through `change`, or through `stage` for a set of staged changes. The person can then review and undo it, and the agent is told what changed. When `write` saves to a server, return its promise. Actions that change the same thing share one `key`. An action whose effect is `consequential` waits for `allow`, and is refused without it.
- `offerGrid` from `@culmen/core/engines/grid` returns the actions of a DataGrid: read rows, sort, filter and propose values for cells. An agent cannot keep its own proposals, because the grid's Keep and Undo buttons are hidden from it.
- `connectWebMcp(operator)` from `@culmen/core/adapters/webmcp` gives the same list to the agent built into the browser, where the browser supports WebMCP, and does nothing elsewhere. It returns a function that disconnects, and `operator.destroy()` disconnects too. WebMCP is a draft, and the browser does not say which agent calls, so all of them count as one, with the id `browser`.
- Each change of a value goes through the same `on…Change` callback as a click, with `source: "agent"` and the agent's id, and can be refused. Opening or closing a dialog, popover or menu carries the source but not the id.
- `operator.changes` holds what the agents changed. `undo(ids)` puts values back and leaves alone what the person changed since. Passwords and one-time codes are never recorded, so they cannot be undone.
- Submitting or resetting a form and pressing a danger button wait for `allow`. Without it they are refused. An approval no longer counts when the wording of the control changes, or when another agent changes the same form, while the person decides. While `allow` runs, read the page with `planner.snapshot()`: `query` and `act` wait until the step is decided. Mark any other control that needs the person with `data-agent-confirm="What it does"`.
- `AgentPresence` draws a frame around the control each agent is using. Subscribe to `operator.presence` and pass it `operator.presence.current()`.
- `ChangeReview` lists the changes for the person to keep or undo. Read them with `createStoreSignal(operator.changes.subscribe, () => operator.changes.changes())` from `@culmen/solid/store-signal`.
- `ApprovalRequest`, `ChangeReview` and `Question` are hidden from agents, so an agent cannot answer for the person. Put `data-agent-hidden` on any approval UI of your own.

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

## Content security policy

The behavior layer adds a few style rules to the page. A policy without `'unsafe-inline'` in `style-src` blocks them, so tell it how to add them with one tag in `<head>`:

```html
<meta property="csp-nonce" />
```

The rules then arrive as constructed style sheets, which no policy blocks. If your policy has a nonce for styles, put it in the tag: `<meta property="csp-nonce" nonce="…" />`. Some components need `style-src-attr 'unsafe-inline'` too when a server renders them, such as Slider, Avatar and Tree, because their HTML carries `style` attributes until the page hydrates.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

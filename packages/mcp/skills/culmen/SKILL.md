---
name: culmen
description: Build SolidJS 2 interfaces with Culmen components, tokens and CSS. Use when a project depends on @culmen/solid, @culmen/css or @culmen/tokens, or when asked to build UI with Culmen.
---

# Building with Culmen

## Setup

1. Install `@culmen/solid`, `@culmen/css`, `@culmen/tokens`, `@culmen/icons`, `@culmen/core`, `solid-js` and `@solidjs/web`.
2. Import `@culmen/tokens/theme.css` once, at the app entry. It loads Mona Sans, so add no font. To use another typeface, override `--culmen-font-family-text` and `--culmen-font-family-heading` on the `.culmen` root.
3. Import the stylesheet of each component you use: `@culmen/css/<name>.css`. A stylesheet already imports those of the components it renders.
4. Put the `culmen` class on `<html>`. It follows the system color scheme. Set `data-mode="light"` or `data-mode="dark"` on it to fix the mode. On any other element, the page behind it stays white in dark mode and has to be colored by hand. Culmen does not style the page itself, so set `body { margin: 0; }` when the app should fill the window.
5. Components draw their own icons with no setup. Where a component takes an icon, import it: `import { approvalIcon } from "@culmen/icons"`. Pick icons by meaning: `@culmen/icons/meanings` gives each name's meaning and search words. For an empty screen, put a scene in the media of `Empty`: `<Scene scene={noResultsScene} />`, with the scene from `@culmen/icons/scenes`. For onboarding, `@culmen/icons/3d/<name>.webp` is a 3D picture of the same icon, for 48 px and up. When a name is known only at run time, pass the name, such as `icon="approval"`: the first one that shows loads the drawings of every icon. For a file's type, use `icon={fileTypeIcon("src/app.tsx")}`, with `fileTypeIcon` from `@culmen/icons`.
6. With Vite, set `optimizeDeps: { exclude: ["@ui-sdk/core"] }` in the config. Without it the development server loads two copies, and overlays stop working together.
7. Import each component from its own entry: `import { Button } from "@culmen/solid/button"`.
8. To let people switch between light and dark, wrap the app in `ThemeProvider` from `@culmen/solid/theme` and call `setMode` from `useTheme()`. It sets `data-mode` and remembers the choice.
9. To use TanStack Form, install `@tanstack/form-core` and take `createForm`, `createField` and `useStore` from `@culmen/solid/tanstack-form`. `fieldProps(field())` from `@culmen/core/adapters/tanstack-form` gives a component its value, name and error, `checkedProps(field())` gives a Checkbox or Switch its name and state, and `formErrors` gives the errors of an ErrorSummary.
10. To show a chat from an AI kit, turn its messages into Culmen's `ChatMessage` list and draw each part: `fromAiSdkMessages(chat.messages, streaming)` from `@culmen/core/adapters/ai-sdk` for Vercel's AI SDK, `fromTanStackMessages(messages, streaming)` from `@culmen/core/adapters/tanstack-ai`, and `fromPiState(agent.state, approvals.current())` from `@culmen/core/adapters/pi`, where `createPiApprovals` holds a tool until a person answers. `applyAgUiEvent` from `@culmen/core/adapters/ag-ui` adds an AG-UI event to the list. Call them again on each change, and for Pi once more after `agent.waitForIdle()`, because its last event comes before it is idle. To feed RequestInbox or RunTimeline as well, give each snapshot to `createChatRun` from `@culmen/core/adapters/chat-runs`.
11. If the app has a content security policy without `'unsafe-inline'` in `style-src`, add `<meta property="csp-nonce" />` to `<head>`, with the policy's nonce as `nonce` when it has one. Without the tag, the browser blocks styles that popups need.

## Find the right component

Culmen and Solid 2 may be newer than your training data, so look up each component before you write code with it.

The docs that ship in `@culmen/solid` match the installed version:

1. Read the index, `node_modules/@culmen/solid/docs/llms.txt`. It lists every component by category, then the blocks. A block is a whole page, such as a chat or an inbox. For a page like one of them, start from the components that block names.
2. Read `node_modules/@culmen/solid/docs/components/<name>.md` for each component you plan to use.

If the package has no `docs` folder, the docs site serves the same files.

If the `culmen` MCP server is connected, use its tools instead, in this order:

1. `search_components` with one query for each part of the screen.
2. `compare_components` when two or more results could fit.
3. `get_component` with no sections to see the outline, then only the sections you need.
4. `check_plan` on the planned tree of components and props before you write code, and fix every error.
5. `search_icons` with one query for each icon, by what it means, such as "delete a file".
6. `get_tokens` for the custom properties to theme or style with.

## Rules

- Pick components by their spec. Every component's `useWhen` and `doNotUseWhen` say when it fits. Read them before choosing between similar components, such as Dialog, Drawer and Popover.
- Pass only the values a spec lists for a prop. A prop not in the spec goes through to the rendered element.
- Style with tokens. Use `--culmen-*` custom properties instead of raw colors, sizes or durations, and override them on the `.culmen` root, not on `:root`.
- Keep the anatomy. Put each part inside its root, as the spec's parts and markup show.
- Read the second argument of an `on…Change` callback when it matters who made the change. `details.reason` and `details.source` say why and how, `changedBy(details)` from `@culmen/core` gives `"person"`, `"agent"` or `"app"`, and `details.cancel()` refuses the change.
- Write Solid 2, not Solid 1 or React: read props without destructuring, and call `flush()` before you read the DOM in tests.
- Read a store from `@culmen/core`, such as staged changes, with `createStoreSignal(changes.subscribe, () => changes.changes())` from `@culmen/solid/store-signal`. It follows the store and stops with the component.
- Show a loader with `createLoading(pending)` from `@culmen/solid/loading`. Spinner and Skeleton appear after 300 ms, and it keeps one that has appeared on screen for at least 300 ms.
- Every label, name and status must be text. Never use color alone to carry meaning.

## Space

Space shows what belongs together. Use Stack and Grid for the space between things, with a step of the scale as `gap`, and give siblings no margins of their own.

| Between                                                | `gap`                                                | Size        |
| ------------------------------------------------------ | ---------------------------------------------------- | ----------- |
| Parts of one small thing, such as an icon and its text | `1` or `2`                                           | 4 or 8 px   |
| Related items, such as the fields of a form            | `3` or `4`                                           | 12 or 16 px |
| Groups                                                 | `6` or `8`, at least twice the gap inside each group | 24 or 32 px |
| Sections of a page                                     | `10` to `20`                                         | 40 to 80 px |

- Use one gap for all siblings at the same level.
- Give more space to what matters more.
- On a narrow screen, reduce the space between sections first and keep the gaps inside groups.

## Motion

Follow these rules for motion you add:

- The more often people see something, the less it moves. What a keyboard shortcut opens, such as a command palette, appears at once.
- Take every duration and easing from `--culmen-duration-*` and `--culmen-easing-*`. An exit is faster than its entrance.
- Animate only `opacity`, `translate`, `scale` and `rotate`, so nothing around the element shifts.
- Use transitions for states, so a person can reverse one halfway. Keep keyframes for loops such as a spinner.
- A status never overshoots or bounces. A checkmark, badge or progress bar goes straight to its place.
- Under `prefers-reduced-motion: reduce`, drop movement. A fade can stay.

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

For a link that changes such state, spread the third value: `const [page, setPage, linkTo] = createUrlState(…)`, then `<a {...linkTo("team")}>`. A press changes the page without a reload, and opening the link in a new tab still works.

Use `history: "push"` for state that Back should undo, such as a tab or a page. Keep the default `"replace"` for text typed into a field.

To remember a setting on this device instead, such as a collapsed sidebar, hidden columns or a page size, pass `source: browserStorage("my-app")` from `@culmen/core/url-state`. Give one app one storage key: each setting is a param in it.

## Before you finish

- Run the project's type check and build. The types name every part and prop, so most mistakes show up there.
- Check that the stylesheet of every component you import is imported too. A missing one leaves the component unstyled with no error.
- Look at the page in light and dark mode when you can run it. A blank space where an icon belongs means that no icon has the name it was given.

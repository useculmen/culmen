---
name: culmen
description: Build SolidJS 2 or React interfaces with Culmen components, tokens and CSS. Use for any UI work in a project that depends on a @culmen package, such as a form, table, dialog, chat, dashboard, theme or dark mode, or when asked to build UI with Culmen.
license: MIT
---

# Building with Culmen

## Setup

1. Read the file for your framework, which has its install step and rules: [solid.md](solid.md) for SolidJS 2 or [react.md](react.md) for React. Below, `@culmen/<framework>` stands for `@culmen/solid` or `@culmen/react`.
2. Import `@culmen/tokens/theme.css` once, at the app entry. It loads Mona Sans, so add no font. To use another typeface, override `--culmen-font-family-text` and `--culmen-font-family-heading` on the `.culmen` root.
3. Import the stylesheet of each component you use: `@culmen/css/<name>.css`. A stylesheet already imports those of the components it renders.
4. Put the `culmen` class on `<html>`. It follows the system color scheme. Set `data-mode="light"` or `data-mode="dark"` on it to fix the mode. It shows high contrast colors when the device asks for more contrast, and `data-contrast="more"` or `data-contrast="standard"` fixes that. On any other element, the page behind it stays white in dark mode and has to be colored by hand. Culmen does not style the page itself, so set `body { margin: 0; }` when the app should fill the window.
5. Components draw their own icons with no setup. Where a component takes an icon, import it: `import { approvalIcon } from "@culmen/icons"`. Pick icons by meaning: `@culmen/icons/meanings` gives each name's meaning and search words. For an empty screen, put a scene in the media of `Empty`: `<Scene scene={noResultsScene} />`, with the scene from `@culmen/icons/scenes`. For onboarding, `@culmen/icons/3d/<name>.webp` is a 3D picture of the same icon, for 48 px and up. When a name is known only at run time, pass the name, such as `icon="approval"`: the first one that shows loads the drawings of every icon. For a file's type, use `icon={fileTypeIcon("src/app.tsx")}`, with `fileTypeIcon` from `@culmen/icons`.
6. Import each component from its own entry: `import { Button } from "@culmen/<framework>/button"`.
7. To show a chat from an AI kit, turn its messages into Culmen's `ChatMessage` list and draw each part:
   - Vercel's AI SDK: `fromAiSdkMessages(chat.messages, streaming)` from `@culmen/core/adapters/ai-sdk`.
   - TanStack AI: `fromTanStackMessages(messages, streaming)` from `@culmen/core/adapters/tanstack-ai`.
   - Pi: `fromPiState(agent.state, approvals.current())` from `@culmen/core/adapters/pi`, where `createPiApprovals` holds a tool until a person answers. Call it once more after `agent.waitForIdle()`, because Pi's last event comes before it is idle.
   - AG-UI: `applyAgUiEvent` from `@culmen/core/adapters/ag-ui` adds one event to the list.

   Call them again on each change. To feed RequestInbox or RunTimeline as well, give each snapshot to `createChatRun` from `@culmen/core/adapters/chat-runs`.

8. If the app has a content security policy without `'unsafe-inline'` in `style-src`, add `<meta property="csp-nonce" />` to `<head>`, with the policy's nonce as `nonce` when it has one. Without the tag, the browser blocks styles that popups need.

## Find the right component

Culmen may be newer than your training data, so look up each component before you write code with it.

The docs that ship in `@culmen/<framework>` match the installed version:

1. Read the index, `node_modules/@culmen/<framework>/docs/llms.txt`. It lists every component of that framework by category.
2. Read `node_modules/@culmen/<framework>/docs/components/<name>.md` for each component you plan to use.

If the package has no `docs` folder, read the index at `https://ui.veksh.com/llms.txt`, or `https://ui.veksh.com/react/llms.txt` for React. It links the same pages for the newest version.

If the `culmen` MCP server is connected, use its tools instead, in this order. The first four, and `export_surface`, need `framework`: `solid` when the app's `package.json` lists `@culmen/solid`, or `react` when it lists `@culmen/react`.

1. `search_components` with one query for each part of the screen.
2. `compare_components` when two or more results could fit.
3. `get_component` with no sections to see the outline, then only the sections you need.
4. `check_plan` on the planned tree of components and props before you write code, and fix every error.
5. `search_icons` with one query for each icon, by what it means, such as "delete a file".
6. `get_tokens` for the custom properties to theme or style with, by name or by an everyday word such as "spacing".

`export_surface` turns a screen that an agent made as an A2UI surface into code for your framework.

## Rules

- Pick components by their spec. Every component's `useWhen` and `doNotUseWhen` say when it fits. Read them before choosing between similar components, such as Dialog, Drawer and Popover.
- Pass only the values a spec lists for a prop. The page of a component lists the props of each part under All props, and says which parts also take the attributes of their element.
- For a form that a person fills in and saves, describe its fields to Form instead of wiring each input, its error and its save by hand. Pass a component of your own for one field in `controls`.
- To focus a field from code, pass it a `ref` and call `focus()`. The `ref` of TextField, TextArea, NumberField, Checkbox, Combobox, DatePicker, PromptInput and PromptEditor is the field itself, and that of Select is its button. Do not search the page for the input.
- Style with tokens. Use `--culmen-*` custom properties instead of raw colors, sizes or durations, and override them on the `.culmen` root, not on `:root`.
- Keep the anatomy. Put each part inside its root, as the spec's parts and markup show.
- Read the second argument of an `on…Change` callback when it matters who made the change. `details.reason` and `details.source` say why and how, `changedBy(details)` from `@culmen/core` gives `"person"`, `"agent"` or `"app"`, and `details.cancel()` refuses the change.
- Every label, name and status must be text. Never use color alone to carry meaning.

## Shared state

A component with a `default…` prop keeps its own state. To use that state beside the component, such as a filter count in the page header, hold it in the app. Where the page of the component lists the same prop without `default`, pass it and its `on…Change` callback together, and read your own value. Do not read it back from the page.

- For a Send button outside a prompt, use PromptEditor with your own `value` and `attachments`. `canSubmitPrompt` and `promptToText` from `@culmen/core` say whether there is something to send and what. PromptInput keeps its text and files to itself.
- For a form in a dialog, put `Form.Root` inside `Dialog.Content`, around `Dialog.Body` with `Form.Fields` and `Dialog.Actions` with `Form.Submit`.
- Most controls show when you pass their data or callback, such as `models` or `onRetry`. A few have a switch of their own, such as `attachable` on PromptInput.
- When one component serves several places, such as a channel, a thread and an edited message, write one small app component for each place, not one with `isThread` and `isEditing`.

## Surfaces

Decide what a thing is first. Its color, edge and shadow follow from that.

| It is                                | Use                                                                                |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| The page                             | `--culmen-color-bg-canvas`                                                         |
| Content that stands on the page      | Card, or `--culmen-color-bg-surface` with a `--culmen-color-border-default` border |
| Something that floats above the page | Menu, Popover, Dialog or Drawer, never a box styled by hand                        |
| The row or item under the pointer    | `--culmen-color-bg-hover`, and `--culmen-color-bg-pressed` while it is pressed     |

- Card, Menu, Popover, Dialog and Drawer draw their own edge, so add no border or shadow to them.
- Do not put a card in a card. Separate groups with space or a Separator.
- To match a brand, call `defineTheme` from `@culmen/tokens/define-theme` with its color and load the CSS it returns. Do not override color tokens one by one.
- On `--culmen-color-accent-bg`, draw text and marks in `--culmen-color-accent-fg`. For a line, an edge or a dot in the brand color, use `--culmen-color-accent-border`, which shows on every background.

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
- Keep view transitions for a change of page or of a whole view, and do not open an overlay such as Dialog in one. While a transition runs, a press inside the overlay counts as a press outside and closes it.

## Deep links

Components never read or write the URL. To deep-link a component's state, bind its state props, the prop, its `default…` prop and its `on…Change` callback, to your router's search params.

## Let an agent operate the app

To let an agent read and use the app, in the page or through WebMCP, follow "Agents that use the page" in `node_modules/@culmen/core/README.md`. Offer what the app can do with `operator.offer`, and pass each change through `change`, so a person can review and undo it. Do not write WebMCP tools by hand.

## What the app decides

Components cannot know these, so set them in the app:

- Language: wrap the app in `LocaleProvider` from `@culmen/<framework>/locale`. Its `locale` sets how dates and numbers look, and its `messages` replace built-in text. Without it, numbers and dates follow the browser and the text is English. When a server draws the page, choose the locale there, such as from the `Accept-Language` header, and give the same one to the browser, or the text changes when the page starts.
- Text of your own: write dates, numbers and lists with `useFormat` from the same entry, never with a fixed format.
- Page frame: use AppShell, which has the skip link and the main landmark. Give each page its own title, with `documentTitle` on PageHeader or through the router.
- Phones with a notch: add `viewport-fit=cover` to the viewport meta tag when the app should fill the screen. Components then keep clear of the notch. Never turn off zoom.
- Browser bar: set `<meta name="theme-color">` to the color of the page, once for each color scheme with `media`.
- Deleting: give a way back with Toast and `undoAction`, or ask first with AlertDialog when there is none.
- Leaving with changes: Form warns when the tab closes. Use its `onDirtyChange` to stop the router too.
- Page translation: put `translate="no"` on product names, codes and ids that you write yourself.

## Test the app

`@culmen/test` runs in Vitest browser mode and names things as a person reads them, so a test needs no selector.

```tsx
const person = await openApp((root) => render(() => <App />, root));
await person.press("New order");
await person.enter({ Customer: "Ada Okafor", Delivery: "Express", "Gift wrap": true });
await person.in("Orders").editCell({ row: "SO-12", column: "Note", value: "Call first" });
await person.answer("Allow");
await person.sees("The order was sent");
expect(await screenProblems()).toEqual([]);
```

- The person uses real keys, so a step fails when Tab does not reach a control, or when something covers it. With `with: "pointer"`, the person clicks instead.
- When a step fails, its message lists what is on the screen. Read it before you look at the code.
- When two things have the same name, say where with `in()`, such as `person.in("Order history").press("Undo")`.

## Before you finish

- Run the project's type check and build. The types name every part and prop, so most mistakes show up there.
- Check that the stylesheet of every component you import is imported too. A missing one leaves the component unstyled. In development the browser console names it, except for a component that a React server component draws.
- Look at the page in light and dark mode when you can run it. A blank space where an icon belongs means that no icon has the name it was given.

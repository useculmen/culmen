# Culmen for React

## Setup

- Install `@culmen/react`, `@culmen/css`, `@culmen/tokens`, `@culmen/icons`, `@culmen/core`, `react` and `react-dom`. It needs React 19.3 or later.
- Every entry works from a server component, also one made of parts, such as `Dialog.Root`. A component that takes a callback needs a client component around it. To hand a component to a client component, pass an element, such as `<Link href="/x">`, and not the component itself.
- Drawn by a server component, these send no Culmen JavaScript to the browser: `Badge`, `ButtonGroup`, `Card`, `Container`, `DescriptionList`, `Empty`, `Field`, `Grid`, `Heading`, `Highlight`, `Item`, `Kbd`, `Link`, `LinkList`, `Prose`, `QrCode`, `Scene`, `Separator`, `Shimmer`, `Skeleton`, `Sparkline`, `SplitView`, `Stack`, `Table`, `Text` and `VisuallyHidden`. `ButtonLink` and `Stat` send only `Icon`. `Markdown` keeps its parser and code colors on the server. Only its task marks, math and diagrams run in the browser, and Next.js sends their code, about 5 kB gzip, also when the text has none. React and the router still load.
- `Markdown` in a server component also takes `highlight`, `code`, `mention` and `citation`. `math` and `diagram` draw in the browser, so put a Markdown that uses them in a client component.
- To let a router draw the links, wrap `Link` or `ButtonLink`, for example with `createLink` of TanStack Router. Both pass every other prop to their `<a>`.
- To let people switch between light and dark, wrap the app in `ThemeProvider` from `@culmen/react/theme` and call `setMode` from `useTheme()`. It sets `data-mode` and remembers the choice. When a server renders the page, also run `themeScript()` from `@culmen/core` as an inline script in `<head>` and put `suppressHydrationWarning` on `<html>`. Otherwise the page flashes in the wrong mode.
- To use TanStack Form, install `@tanstack/react-form` and use its own hooks. `fieldProps(field)` from `@culmen/core/adapters/tanstack-form` gives a component its value, name and error, `checkedProps(field)` gives a Checkbox or Switch its name and state, and `useStore(form.store, formErrors)` gives the errors of an ErrorSummary.

## Rules

- Write React, not Solid: `className`, camelCase style keys, and plain values where a Solid example calls a signal.
- Props are the ones a spec lists. Event handlers get React's events.
- What a server component passes to a client component, such as the rows of DataTable, is sent to the browser in full. Pass only the fields that the page shows.
- Show a loader with `useLoading(pending)` from `@culmen/react/loading`. Spinner and Skeleton appear after 300 ms, and it keeps one that has appeared on screen for at least 300 ms.
- `changes()` of staged changes returns a new list each time, so do not give it to `useSyncExternalStore`. Keep the list in state: `useEffect(() => staged.subscribe(() => setChanges(staged.changes())), [staged])`.

## Fewer redraws

`@culmen/react` is compiled by the React Compiler, so its rows and parts draw again only when what they get changes. A function or a list written inside the JSX is new on each draw of your component.

- Best, turn on the React Compiler in the app. It keeps such functions by itself.
- Without it, keep the function that draws a row, such as the children of `MessageFeed` or a `cell` of `DataTable`, outside the component or in `useCallback`. An inline one draws every row in view again for each letter typed beside the list.
- Keep `columns` and other lists that you build in the component in `useMemo`.
- Hold state that changes often, such as the text of a prompt, in the smallest component that needs it.

## Deep links

Without a router, use `useUrlState` from `@culmen/react/url-state` with a codec from `@culmen/core/url-state`. Create the codec outside the component:

```tsx
import { urlText } from "@culmen/core/url-state";
import { useUrlState } from "@culmen/react/url-state";

const tabCodec = urlText("account");

function Settings() {
  const [tab, setTab] = useUrlState("tab", tabCodec, { history: "push" });
  return (
    <Tabs.Root value={tab} onValueChange={setTab}>
      …
    </Tabs.Root>
  );
}
```

For a link that changes such state, `const linkTo = useUrlLink("tab", tabCodec)`, then `<a {...linkTo("team")}>`. A press changes the page without a reload, and opening the link in a new tab still works.

Use `history: "push"` for state that Back should undo, such as a tab or a page. Keep the default `"replace"` for text typed into a field.

To remember a setting on this device instead, such as a collapsed sidebar, hidden columns or a page size, pass `source: browserStorage("my-app")` from `@culmen/core/url-state`, also created outside the component. Give one app one storage key: each setting is a param in it.

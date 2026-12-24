# Culmen for React

`@culmen/react` is a preview. It is not on npm yet, and it has fewer components than `@culmen/solid`. When the docs index does not list a component, React does not have it: build from the ones it lists, and do not import the missing one.

## Setup

- It needs React 19.3 or later and goes with `@culmen/css`, `@culmen/tokens`, `@culmen/icons` and `@culmen/core`.
- Every entry works from a server component, also one made of parts, such as `Dialog.Root`. A component that takes a callback needs a client component around it.
- To let a router draw the links, wrap `Link` or `ButtonLink`, for example with `createLink` of TanStack Router. Both pass every other prop to their `<a>`.

## Rules

- Write React, not Solid: `className`, camelCase style keys, and plain values where a Solid example calls a signal.
- Props are the ones a spec lists. Event handlers get React's events.
- A component with a `default…` prop keeps its own state. To hold the state yourself, pass the prop and its `on…Change` callback together.
- `ThemeProvider`, `createUrlState`, `createLoading`, `createStoreSignal` and the TanStack Form helpers are only in `@culmen/solid`. Set `data-mode` on the `.culmen` root yourself to switch the color mode.

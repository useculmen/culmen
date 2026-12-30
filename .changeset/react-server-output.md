---
"@culmen/react": minor
"@culmen/mcp": patch
---

Components that only show things, such as Card, Table, Badge and Prose, send no Culmen JavaScript when a server component draws them. A server component can no longer hand these components themselves to a client component, as in `component={Link}`. Pass an element, or wrap the component in a client file.

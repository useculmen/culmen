# @culmen/mcp

An MCP server that helps coding agents build with [Culmen](https://github.com/useculmen/culmen). It reads the same component specs as the docs, so it can't drift from the components.

```sh
claude mcp add culmen -- npx -y @culmen/mcp
```

Any MCP client can run `npx -y @culmen/mcp` as a stdio server.

| Tool                 | What it does                                                                     |
| -------------------- | -------------------------------------------------------------------------------- |
| `search_components`  | Finds components for up to 8 queries at once                                     |
| `get_component`      | Returns a component's outline with section sizes, or only the sections asked for |
| `compare_components` | Explains when to use each of 2 to 4 similar components                           |
| `check_plan`         | Checks the names, props and nesting of a planned tree of components              |
| `search_icons`       | Finds icons by meaning for up to 8 queries at once                               |
| `get_tokens`         | Lists design token custom properties by name or everyday word, such as spacing   |
| `export_surface`     | Turns an A2UI surface into the source of a Solid or React component              |

`search_components`, `get_component`, `compare_components`, `check_plan` and `export_surface` need `framework`: `solid` when the app depends on `@culmen/solid`, or `react` when it depends on `@culmen/react`. There is no default, and each answer names the framework it is for.

`search_components`, `check_plan`, `search_icons` and the outline of `get_component` answer with data in `structuredContent`, and the same JSON as text for clients that read only text. The first three also publish an output schema. The other answers are Markdown or code. A component name that Culmen does not have is an error.

The server answers for its own version of Culmen. `npx -y @culmen/mcp` runs the newest one, so an app that stays on an older version should name it, such as `npx -y @culmen/mcp@0.8.0`. All `@culmen` packages share one version.

The server also serves the docs indexes, `culmen://llms.txt` for Solid and `culmen://react/llms.txt` for React, the page of each component that they link to, such as `culmen://components/button.md`, and `culmen://skill/SKILL.md`, the rules for building with Culmen. The skill ships in this package under `skills/culmen`, and in `@culmen/solid` and `@culmen/react`, where pnpm and skill installers find it beside a copy of the docs.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)

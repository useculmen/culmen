# Culmen

Culmen is an open source component library for SolidJS 2. It covers traditional, AI and agentic applications with accessible, themeable components that are built to be used correctly by developers and coding agents alike.

Culmen is in early development, so expect breaking changes before 1.0. Browse every component, with live samples and usage, at [ui.veksh.com](https://ui.veksh.com).

## Packages

| Package                             | What it holds                                          |
| ----------------------------------- | ------------------------------------------------------ |
| [`@culmen/solid`](packages/solid)   | Styled, accessible SolidJS 2 components                |
| [`@culmen/css`](packages/css)       | Component stylesheets for any framework or plain HTML  |
| [`@culmen/tokens`](packages/tokens) | Design tokens and the theme stylesheet                 |
| [`@culmen/core`](packages/core)     | Framework-free component specs and shared logic        |
| [`@culmen/icons`](packages/icons)   | Semantic icon names and the SVG sprite that draws them |
| [`@culmen/mcp`](packages/mcp)       | An MCP server and generated docs for coding agents     |

## Quick start

```sh
npm install @culmen/solid @culmen/css @culmen/tokens @culmen/icons solid-js @solidjs/web
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/solid/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

Render components inside an element with the `culmen` class, best on `<html>`, and wrap the app in `IconProvider` so that their icons show. Each component has its own entry point and its own stylesheet.

Coding agents can read [ui.veksh.com/llms.txt](https://ui.veksh.com/llms.txt) or run the MCP server with `npx -y @culmen/mcp`.

## Development

Culmen needs Node.js 26 and pnpm 12.

```sh
pnpm install
pnpm exec playwright install chromium
pnpm check
```

| Command                  | What it does                                                                 |
| ------------------------ | ---------------------------------------------------------------------------- |
| `pnpm check`             | Runs every check that must pass on `main`                                    |
| `pnpm build`             | Builds every package, reusing cached builds                                  |
| `pnpm test`              | Runs every test, in Node and in Chromium                                     |
| `pnpm build:storybook`   | Builds the static Storybook that Cloudflare deploys                          |
| `pnpm deploy:storybook`  | Builds Storybook and deploys it to production                                |
| `pnpm preview:storybook` | Builds Storybook and deploys a preview for the current branch                |
| `pnpm storybook`         | Opens Storybook with every component story                                   |
| `pnpm test:engines`      | Runs the browser tests in Chromium, Firefox and WebKit                       |
| `pnpm screenshots`       | Retakes changed story screenshots in the Playwright container (needs Docker) |
| `pnpm format`            | Formats every file with Oxfmt                                                |
| `pnpm changeset`         | Records a change to a package for its next release                           |

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) before you contribute.

## License

[MIT](LICENSE)

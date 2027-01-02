# Culmen

Culmen is an open source component library for SolidJS 2 and React. It covers traditional applications and those where people work with agents, with accessible, themeable components that are built to be used correctly by developers and coding agents alike.

Culmen is in early development, so expect breaking changes before 1.0. Browse every component, with live samples and usage, at [ui.veksh.com](https://ui.veksh.com). The React components are at [ui.veksh.com/react](https://ui.veksh.com/react/).

## Packages

| Package                             | What it holds                                         |
| ----------------------------------- | ----------------------------------------------------- |
| [`@culmen/solid`](packages/solid)   | Styled, accessible SolidJS 2 components               |
| [`@culmen/react`](packages/react)   | The same components for React 19.3 and later          |
| [`@culmen/css`](packages/css)       | Component stylesheets for any framework or plain HTML |
| [`@culmen/tokens`](packages/tokens) | Design tokens, the theme stylesheet and Mona Sans     |
| [`@culmen/core`](packages/core)     | Framework-free component specs and shared logic       |
| [`@culmen/icons`](packages/icons)   | 320 icons, as single imports and SVG sprites          |
| [`@culmen/mcp`](packages/mcp)       | An MCP server and generated docs for coding agents    |
| [`@culmen/test`](packages/test)     | App tests in the words on the screen, with real keys  |

## Quick start

Render components inside an element with the `culmen` class, best on `<html>`. Each component has its own entry point and its own stylesheet.

### SolidJS

```sh
npm install @culmen/solid @culmen/css @culmen/tokens @culmen/icons @culmen/core solid-js @solidjs/web
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/solid/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

With Vite, also add this to its config. Without it, the development server loads two copies of UI SDK, and overlays stop working together.

```ts
optimizeDeps: { exclude: ["@ui-sdk/core"] },
```

### React

```sh
npm install @culmen/react @culmen/css @culmen/tokens @culmen/icons @culmen/core react react-dom
```

```tsx
import "@culmen/tokens/theme.css";
import "@culmen/css/button.css";
import { Button } from "@culmen/react/button";

export const Save = () => <Button variant="outline">Save</Button>;
```

### Coding agents

Coding agents can read [ui.veksh.com/llms.txt](https://ui.veksh.com/llms.txt), or [the same for React](https://ui.veksh.com/react/llms.txt), or run the MCP server with `npx -y @culmen/mcp`. `npx skills add https://ui.veksh.com` installs the `culmen` skill, which holds the setup steps and rules. The framework packages also carry it, so a project that installs one of them can link it with `npx skills sync`.

## Example apps

[`apps`](apps) holds seven whole apps to run, read and copy from: an operations desk, an AI chat, a mission control for coding agents, a project planner, a workflow studio and, in React, a help center and a team chat.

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
| `pnpm build:storybook`   | Builds the Solid and React Storybooks as one static site                     |
| `pnpm deploy:storybook`  | Builds both Storybooks and deploys to production                             |
| `pnpm preview:storybook` | Builds both and deploys a preview for the current branch                     |
| `pnpm storybook`         | Opens the Solid Storybook with every component                               |
| `pnpm test:engines`      | Runs the browser tests in Chromium, Firefox and WebKit                       |
| `pnpm screenshots`       | Retakes changed story screenshots in the Playwright container (needs Docker) |
| `pnpm build:packed-apps` | Builds the example apps against packed packages, as a customer would         |
| `pnpm format`            | Formats every file with Oxfmt                                                |
| `pnpm changeset`         | Records a change to a package for its next release                           |

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) before you contribute.

## License

[MIT](LICENSE)

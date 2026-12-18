# Culmen

Culmen is an open source component library for SolidJS 2. It covers traditional, AI and agentic applications with accessible, themeable components that are built to be used correctly by developers and coding agents alike.

Culmen is in early development. No package is published yet.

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

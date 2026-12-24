# Example apps

Two whole apps built with Culmen, to run, read and copy from. They use sample data and need no server.

| App                                  | What it shows                                                                                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`operations-desk`](operations-desk) | Orders and customers in a data grid with saved views, filters and groups. An assistant arranges the list, suggests changes that a person keeps or undoes, and asks before it emails anyone. |
| [`ai-chat`](ai-chat)                 | Chats with one model or several at once, with prompts that can be edited into new versions, attachments, a prompt queue, search and saved chats.                                            |

Run one from the root of the repository:

```sh
pnpm install
pnpm build
pnpm --filter operations-desk dev
```

## Use your own data and models

- The operations desk reads its orders from `src/desk/sample.ts`, and `src/assistant/sample-agent.ts` stands in for the agent. A real agent gets the same tools from the same operator.
- The AI chat asks its models through `AskModel` in `src/models/models.ts`. Pass `App` your own `ask` in `src/main.tsx`, a function that streams message parts from your server. A prompt's files arrive as `file` parts whose `url` works only until the page reloads, so upload them in `src/chats/composer.tsx` and use the address your server returns.

To start an app outside this repository, copy its folder without `src/app.test.tsx`, and replace each `workspace:*` and `catalog:` version in `package.json` with the released one.

## Check them as a customer gets them

`pnpm build:packed-apps` packs the Culmen packages, installs the packed files into a copy of these apps in a temporary folder, and type-checks and builds them there. It finds what the workspace hides, such as a file missing from a package. Run it before a release.

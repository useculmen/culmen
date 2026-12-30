# Example apps

Eight whole apps built with Culmen, to run, read and copy from. They use sample data. Six are built with Solid and two with React. Only the help center needs a server, because TanStack Start draws its pages there.

| App                                  | What it shows                                                                                                                                                                                               |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`operations-desk`](operations-desk) | Orders and customers in a data grid with saved views, filters and groups. An assistant arranges the list, suggests changes that a person keeps or undoes, and asks before it emails anyone.                 |
| [`ai-chat`](ai-chat)                 | Chats with one model or several at once, with prompts that can be edited into new versions, attachments, a prompt queue, search and saved chats.                                                            |
| [`mission-control`](mission-control) | A team of coding agents. Requests wait in one inbox, with the one that holds up other agents first. A person comments on a plan, answers, pauses or cancels a run, and replays it moment by moment.         |
| [`project-planner`](project-planner) | One project as a timeline, list, board, calendar and a view by person. A move shows which tasks follow first, and every change can be undone. People can also point at tasks and say what to change.        |
| [`workflow-studio`](workflow-studio) | An agent workflow that people build on a canvas, test, publish and watch. Its results are tiles on a dashboard. A person keeps an answer as a tile, asks for changes, goes back and shares it by link.      |
| [`help-center`](help-center)         | Articles with a search, a contact form and a sign-in page that the server checks, and an assistant that streams its answers and asks before it sends anything. Built with React.                            |
| [`team-chat`](team-chat)             | Channels, direct messages and threads that people and agents share, with search, saved messages and what is new for you. An agent asks in the thread before it acts. Built with React.                      |
| [`team-whiteboard`](team-whiteboard) | A board that several people edit at once, with their pointers, comments beside what they are about, an outline, and an agent whose changes a person keeps or undoes. Open it in two tabs to see both sides. |

Run one from the root of the repository:

```sh
pnpm install
pnpm build
pnpm --filter operations-desk dev
```

## Use your own data and models

- The operations desk reads its orders from `src/desk/sample.ts`, and `src/assistant/sample-agent.ts` stands in for the agent. A real agent gets the same tools from the same operator.
- The AI chat asks its models through `AskModel` in `src/models/models.ts`. Pass `App` your own `ask` in `src/main.tsx`, a function that streams message parts from your server. A prompt's files arrive as `file` parts whose `url` works only until the page reloads, so upload them in `src/chats/composer.tsx` and use the address your server returns.
- Mission control keeps every run in one event log. `src/fleet/sample-agents.ts` stands in for the agents. Pass `App` your own `connect` in `src/main.tsx`, a function that reports your agents' events to the log and sends them each answer, pause, resume and cancel. When `send` rejects, the person can send it again. Comments on a plan are events in the log, so read them there with `log.subscribe`.
- The project planner reads and saves its tasks in `src/plan/saved.ts`. Replace those functions with calls to your server. `src/voice/browser-voice.ts` hears and speaks through the browser, which may send the sound to the browser's maker, and `src/voice/sample-agent.ts` stands in for the agent and knows a few sentences. Pass `App` your own `voice` in `src/main.tsx`, a function that returns a `VoiceTransport` for your voice service. It gets the same actions.
- The workflow studio talks to a `Backend`, in `src/studio/backend.ts`. Your server runs the published workflow, so it goes on when nobody has the app open. The app reads the published workflow and the earlier runs, publishes, starts and stops runs, hears about each run and asks questions. A test run has `isTest`, so your server can leave out the emails. Pass `App` your own `createBackend` in `src/main.tsx`. The browser keeps the workflow, the dashboard and the views that people keep. `src/results/sources.ts` names the data a view can show, and a view holds only those names. Give your agent `viewGuide` from `@culmen/core/engines/views` with them, and with `changing` when a person changes a view. A shared link holds the view itself, so a server could store it and send a short address. It does not keep the runs or the answers.
- The help center reads its articles in `src/help/articles.server.ts`, and `src/help/assistant.server.ts` stands in for the assistant. Both run only on the server. `src/help/account.server.ts` checks a sample password and starts no session, so check yours and set your cookie there. The sign-in page refuses a form that another site sent. It compares `Origin` with the address of the request, so your proxy must pass on the host and the protocol. `src/help/support.server.ts` checks a message but sends it nowhere, so send it there. The build makes `dist/client` for your file host, and `dist/server/server.js`, whose default export has the `fetch` function that your server calls.
- The team whiteboard keeps the board and its comments in a [Yjs](https://yjs.dev) document. `yjsRecords` and `yjsPeople` from `@culmen/core/adapters/yjs` read and change it. `src/sync/tabs.ts` shares it between the tabs of one browser and saves it there. Pass `App` your own `connect` in `src/main.tsx`, a function that takes the document and returns `awareness` and `destroy`. A `WebsocketProvider` from `y-websocket` has both. Also pass the `user` who is signed in. Your server must check who may read and write the board. A board on your server starts empty, because only `connectTabs` adds the sample. People cannot add images until you give Whiteboard an `uploadImage`.
- Team chat talks to a `ChatService`, in `src/chat/service.ts`. It loads a conversation in pages, sends each change to your server, and hears what others do through `connect`. After a break in the connection, `connect` reports what the person missed. A message reported twice shows once, because the app knows it by its `id`. A change shows at once and goes back when its call rejects, and a message that did not go out can be sent again. Pass `App` your own service in `src/main.tsx`. An attached file is only kept in the browser, so upload it in `src/screens/composer.tsx`.

To start an app outside this repository, copy its folder without its `.test` files, and replace each `workspace:*` and `catalog:` version in `package.json` with the released one.

## Check them as a customer gets them

`pnpm build:packed-apps` packs the Culmen packages, installs the packed files into a copy of these apps in a temporary folder, and type-checks and builds them there. It finds what the workspace hides, such as a file missing from a package. Run it before a release.

# Working in this repository

These rules apply to every contributor, human or agent.

## Principles

- Every file, dependency and test must earn its place. Do not add what the change does not need.
- One tool does each job. Do not add a second tool for a job that already has one.
- Every dependency version lives in the pnpm catalog in `pnpm-workspace.yaml`, and packages refer to it with `catalog:`. Catalog mode is strict, so pnpm refuses any other version. Peer ranges use `catalog:peers`.
- pnpm installs no package version younger than one day (`minimumReleaseAge: 1440`). Pick the newest version that is old enough instead of adding an exclusion.
- `main` is always releasable.

## Layout

- `@culmen/tokens`, `@culmen/icons`, `@culmen/css`, `@culmen/core`, `@culmen/conformance`, `@culmen/mcp` and `@culmen/test` know nothing about any framework.
- `@culmen/mcp` builds the agent docs (`llms.txt`, `llms-full.txt` and one page per component) from the specs for Solid, and again under `/react` for React, and Storybook serves them. A spec change updates them with no other edit. It also holds the `culmen` skill for people who build with Culmen, in `skills/culmen`, with the rules of one framework in `solid.md` or `react.md`, and a framework package writes that folder and the docs into its own tarball when it is packed.
- A framework package such as `@culmen/solid` holds only component files, their stories and examples, and the test file that runs the shared conformance suite.
- In `@culmen/react`, a component's prop types sit in `types.ts` beside it. Its props match Solid's, except where React has its own name for one, such as `className`, and event handlers get React's events. A component file starts with `"use client"` when its own code needs the browser: state, effects, context, a ref, an event handler or UI SDK. Such a file exports only functions, because a server component cannot read a property of anything else. So `index.ts` puts the parts of a component such as `Dialog` together. The A2UI catalogs are the exception: an app puts them together in a client module of its own. A file without that line also runs in a server component and sends no script, and it may draw client components with props that can be sent. `packages/react/build.ts` writes it twice from one source: compiled in `dist`, and plain in `dist/server`, which the `react-server` condition picks, because code from the React Compiler does not run there. `client.test.tsx` checks what such a file uses, and `packages/css/server-parts.test.ts` checks the output and the list in `react.md`. The React stories are compared with Solid's screenshots, so both frameworks must look the same.
- `@culmen/react` supports React 19.3 and later and ships compiled by the React Compiler. `packages/react/compiler.ts` does it for the build, the tests and Storybook, and fails on code the Compiler cannot compile. So keep `import()` in a function at the top of the file. The Compiler takes a function for a component only when it calls a hook or holds JSX outside a callback, so return a list inside a fragment. In a hook of our own, read a context with `useContext`, because after `use` the Compiler keeps nothing in it. An element whose props did not change is not drawn again, so a part that must follow a change takes that change as a prop. A row, cell or node of a list is still its own `memo` component with plain props, because one new item makes the whole list run again. Use `useEffectEvent` for the newest callback in an effect, and `useMemo` only for a value that an effect depends on.
- UI SDK draws every part of a component again when its root draws. In a long list, wrap that root in `memo` with `sameProps` from `packages/react/src/use-kept.ts`, give it callbacks from `useKeptCallback`, and hand the rows down through a context, as `tree.tsx` does. `drawn.test.tsx` counts the components that one change draws. Add a case there for a component that people type in, drag in or stream into, or that shows a long list. A story that only passes props to its component also fails when a list of more than six draws again because only its parent did.
- `@culmen/core/controls` holds what a framework package needs to report and refuse a change to a native control. It is the entry point to use instead of copying such code into a framework package.
- `pnpm scaffold <name> <category>` writes a new component's spec, stylesheet, conformance suite, Solid folder, story, example and changesets. The result passes every check except the one that asks for a complete spec, so start there.
- `packages/solid/src/<name>/example.tsx` is the example on the component's docs page. It is the shortest code a real app would start from: every required prop, the callback the app needs, and the stylesheet of each component it uses. Its relative imports become `@culmen/solid/<name>` on the page. The type check covers it, and a test renders it and runs axe. `packages/react/src/<name>/example.tsx` is the same example in React. It starts with `"use client"` and imports from `index.ts`. The React docs list a component once it has one, and a test fails while it is missing.
- `apps/<name>` is an example app, built only from what a customer can import. It is private, needs no changeset and uses sample data. `apps/<name>/src/app.test.tsx` runs it, and `screenProblems` in `apps/screens.ts`, which comes from `@culmen/test`, checks a screen on a desktop and a phone in both modes. `apps/help-center` and `apps/team-chat` are in React, and the lists of React apps are in `oxlint.config.ts` and `vitest.config.ts`. The help center runs on TanStack Start, and its `app.test.ts` starts the real server and fails on a hydration warning. Its articles are drawn by a server component. `pnpm build:packed-apps` builds the apps from packed packages, so run it before a release.
- `@culmen/test` tests an app in the words on its screen, and `apps/operations-desk/src/app.test.tsx` shows how. Its person presses real keys, because an operator's action sets a value without them, so a key that broke would pass. `packages/conformance/src/person.ts` runs each of its steps in Solid and React, by keyboard and by pointer. When a component takes a value or an answer in a new way, add it there.
- `pnpm spec:markup <name>` prints the markup that the component's first story renders, without the attributes a spec leaves out. Use it to write or check `markup.html` in the spec of a component built on UI SDK parts.
- A spec's `summary` says what the component is in a sentence or two, because the docs index and search results repeat it. Finer points of how it behaves go in `behavior`, which only the component's page shows.
- `since` in a spec is the version its component arrived in, under the name it has now. `pnpm scaffold` writes the next version.
- In development, a component without its stylesheet says so in the console. The builds of the framework packages add that check from `packages/core/src/dev.ts`, and a production build drops it. The output for server components has no such check.
- Every prop that Culmen declares has a sentence in the spec of the component that declares it: `holds` in `data` and `state`, and `other` for the rest, such as callbacks, `...Label` texts and limits. The build writes these sentences above the props in the published `.d.ts` files, and the page of a component lists the props of each part from the types, so source files stay free of comments. `packages/mcp/src/api.test.ts` fails while a sentence is missing, and `node packages/mcp/scripts/missing-props.ts` prints what is left, with types. `notInside` names the components that a component must not be put in.
- A spec lists the content a component takes in `data` and what an agent can do with it in `actions`. Fields that share data take it from `packages/core/src/field-data.ts`, and `packages/solid/src/spec-data.test-d.ts` makes the type check fail when a value the data allows does not fit the Solid prop, or a required prop is missing from the data. Add the component there when you give its spec `data`. `packages/react/src/spec-data.test-d.ts` does the same for React, and also checks the props that control each `state`.
- People save views made of catalogue components, and `@culmen/core/engines/views` opens them after an upgrade. `catalog-promises.txt` there lists what such a view relies on: names, props, options, defaults, state and functions. A new component adds its lines with `pnpm exec vitest run --project node packages/core/src/engines/views -u`, and no line is ever deleted. When a change breaks a line, add a step to `catalogSteps` in `level.ts` that says what it became, with the next level after a release. `saved-views-level-1.txt` in `@culmen/conformance` holds what a person notices in whole views: roles, names, values and what a press sends. Change it only when people should notice the difference, and say so in the pull request.
- In `data`, `content` is text, `component` is one child component and `components` is a run of them. Only a spec that lists `data` joins the A2UI catalogue, so write `data: {}` for a component that takes none. Name the action that activates a control `press`: it becomes the control's A2UI action. The catalogue offers an agent only state whose type is text, a number, a boolean or a list of them, and leaves out a component when that would lose what the person enters. Set `view: true` on state that only changes what shows, such as the zoom of a chart, and it does not count. Set `needsApp: true` on a component whose result goes out only through callbacks, such as an answer to an approval, and the catalogue leaves it out too. Give an address the type `url`, with `loads` when the browser fetches it, so an agent's address is checked first. Then add the component to `packages/solid/src/a2ui-catalog/components.ts`, which draws it in `A2uiSurface`.
- A block's `actions` name what an agent can do with the whole screen, in the words of the task, such as `fillRequest`. Its story offers them through `operator.offer`, and every change goes through `change` or `stage`, so a person can undo it. A screen offers at most 25 tools, counting the four that work on any control.
- Package exports and the Solid build find components and engines by pattern (`src/*/index.ts`, `src/*.css`, `src/specs/*.ts`, `src/engines/*/index.ts`), so adding a component edits no shared list.
- A component's built-in text lives in `packages/core/src/messages/<name>.ts`, and the component reads it with `useMessages`, so an app ships only the text it uses. A block is described in `packages/core/src/blocks/<name>.ts`. Each folder's `all.ts` has one line per file, which merges as a union, and a test fails when a line is missing.
- Token custom properties sit on `:root` and on each `.culmen` root, so a build that lowers `light-dark()` still resolves them, and theme overrides target `.culmen` rather than `:root`. Color scheme and any base styles apply only inside a `.culmen` root, and `data-mode="light"` or `data-mode="dark"` on that root fixes the mode. Tests and Storybook render inside `body.culmen`.
- Stories set `parameters: { spec }`, and their controls come from the spec. Each framework has its own Storybook. `pnpm build:storybook` puts them under `/solid` and `/react` of one site, with the agent docs at its root, and `packages/react/.storybook/manager.ts` links a component's page in one to the same page in the other.
- Sample data that the stories of more than one framework show, such as a chat, is in `packages/conformance/src/samples`.
- One story works on every screen, so there are no separate phone or desktop stories. A block fills the screen it gets, and a component's story sets a width that shrinks with the screen. A test renders every story 320 CSS pixels wide and fails when one scrolls sideways. `parameters.phoneHeight` adds a phone image to a story whose layout changes there.
- A control that says nothing at rest, such as Copy on a code block, shows when the pointer or the focus is on the part it belongs to. Its stylesheet hides it with `opacity` inside `@media (hover: hover) and (not (any-pointer: coarse))`, so it keeps its place and a touch screen always shows it. The controls of a message (MessageActions and the add button of Reactions) use `(hover: hover) and (pointer: fine)` instead, so a laptop with a touch screen hides them too. There a tap on the message shows them, and they take a press only once they show, so a tap never runs an action nobody saw. Add it to `packages/css/src/reveal.test.ts`. A control people need in order to go on, such as an answer, a close button or a stop button, always shows.
- A story's title is `storyTitle(spec)` from `@culmen/core`, so it follows the spec's category. The sidebar order in `packages/solid/.storybook/main.ts` comes from `categories`.

## Words

Specs, props, stories and docs use one word for each idea.

- An **agent** acts or responds and is not a person. A **model** is what an agent runs on, and its **effort** is how long it thinks before it answers. `from="assistant"` on Message is the one exception, because the protocols send that word.
- A **conversation** holds **messages**. A person writes a **prompt**, the agent's message back is a **response**, and a **reply** is a message in the thread under another message. A **quote** is text from a message that a person puts at the start of a prompt.
- A **suggestion** is a whole prompt offered for one click. A **template** is a prompt with **blanks** that a person fills in, written {{name}}. A **change** is what an agent edited or wants to edit, and a person keeps or undoes it.
- A **run** is one piece of work by an agent. A **request** is an approval, a question or a form that waits for a person, and an **answer** is what the person decides.
- A **task** is something that a person does, and Checklist lists tasks. An agent's Plan has **steps**. A **hint** is the text of a Tooltip, and a **coachmark** is a dot that opens a card about something new.
- A **notification** tells a person that something happened while they were elsewhere, and stays in a list. A **topic** is what notifications are about, such as mentions, and a **way** is how one reaches the person, such as email.
- A **job** is work that the app does in the background, such as an import or an export.
- A **tool** is something an agent may use, such as web search. To **queue** a message is to hold it until the response is done, and to **steer** is to send it into the response that is still being written.
- An event **repeats** by a rule, and each time it happens is an **occurrence**. All of them together, like one run of values in a chart, are a **series**. A **period** is one whole month, quarter or year.
- A **view** is a screen that a person asked an agent for and kept. It shows the data of the app by **path** and holds none of it, and each such path the app fills is a **source**.
- A **version** is one of several forms of a message, a plan or an **artifact**, which is something an agent made.
- A **tone** is what a color means: `neutral`, `muted`, `accent`, `success`, `warning` or `danger`. A **variant** is how a component is drawn, such as `solid` or `outline`. `toast.error()` is the one exception, because UI SDK and every other toast library use that name.
- How far work has got is its `status`: `idle`, `pending` (not started), `preparing` (input still being written), `waiting` (for a person), `running`, `paused`, `done`, `failed`, `denied`, `skipped` or `canceled`. A component takes only those that apply, and adds a word only for a stage that these do not cover, such as `uploading` for a file. `state` is for what a person changes, such as open or selected.

## Names

One idea has one name in the props, data, parts and classes of every component. Look for a component that already takes the same thing before naming a prop.

- `label` names a thing, `description` is the smaller text under it, and a prop that replaces a built-in text ends in `Label`.
- `tone`, `variant` and `status` mean what Words says. `invalid`, `disabled` and `readOnly` are not statuses.
- A true or false prop or data field has no `is` in front, such as `unread`. A variable, a function or a value that an engine works out does, such as `isUnread`.
- A value that a person changes comes as `x`, `defaultX` and `onXChange`.
- A callback that asks the app to act starts with the verb, such as `onRemove` or `onOpenFile`. One that reports a press on a part names the part first, such as `onCardPress`.
- `fileName` is the name of a file, `maxFileSize` is in bytes and `duration` is in seconds.
- A part has a camelCase name in the spec and the same words in kebab-case in its class.
- UI SDK and web standards keep their own names, such as `onSelect`, `maxLength` and `readOnly`.

## Code

- Source files carry no comments. Say it with names, types and the component spec.
- Format with `pnpm format`. Oxfmt runs with its defaults and has no configuration file.
- Oxlint fails on any warning. It runs Solid's `configs/v2` rules from `eslint-plugin-solid` on `packages/solid` and its own React rules on `packages/react`. It also fails when files import each other in a loop, so move what both need into a file of its own. Its configuration is `oxlint.config.ts`.
- Import from another package by its name, such as `@culmen/core/filter`, and inside a package by a relative path with its extension, such as `../button/button.tsx`. TypeScript turns only a relative path into the `.js` path that ships. Only a test or a setup file may reach into another package by a relative path.
- TypeScript runs in strict mode with `exactOptionalPropertyTypes`, from the root `tsconfig.json`. `packages/react/tsconfig.json` extends it only to set React's JSX, so the type check runs once for each.
- `pnpm check` must pass before you push. The pre-push hook runs it.
- Turborepo runs package builds and caches them by their inputs, so an unchanged package is not rebuilt. `pnpm check` runs only the tests affected by changes since `origin/main`. Finish all fixes first, so that one check covers them. When a file changed since the last check, run it again without asking. When none did, the last result stands.

## Tests

- Component tests run in Chromium through Vitest browser mode. `pnpm test` runs every project's Chromium instance. Run `pnpm exec playwright install chromium` once. Firefox and WebKit support is deferred; `pnpm test:engines` runs all three when their browsers are installed.
- Call `flush()` from `solid-js` before asserting on the DOM. Solid 2 applies updates on the next microtask.
- Each story file is also a test file. The `storiesAsTests` plugin in `vitest.config.ts` runs the checks in `story-support/test-*.tsx` on its stories, so a change tests only the stories that use it. A check for every story goes there, and not into a test that loads all stories.
- In tests, the `directImports` plugin points an import from `@culmen/core` or `@culmen/icons` at the module that defines the name. A module inside `packages/core/src` imports from the file it needs and never from `index.ts`, because everything that imports the index is tested on every change to core.
- Every story is rendered in light and dark mode and compared with its screenshot in `__screenshots__`. The references are taken in the official Playwright container, and the screenshot tests run only there: in `pnpm screenshots` and in the Release workflow, which runs in the same image. After an intended visual change, run `pnpm screenshots`, which needs Docker, and review the new images. It retakes the Solid references, then fails if React looks different. Without Docker, name each story that changed in the pull request. `theme.css` loads Mona Sans, the font the tokens name, so screenshots do not depend on the fonts installed on the machine.
- `packages/css/rules.test.ts` checks every stylesheet: all rules sit in the components layer, every `--culmen-*` property it reads is defined by a token or a stylesheet, classes start with `culmen-`, colors come from tokens or system colors, spacing, position and size use logical properties, no `px` value is over 2, `:hover` sits inside `@media (hover: hover)`, a control that takes the hover color has an `:active` rule with the pressed color, and a field's text is at least 1rem when the pointer is coarse.
- `packages/css/src/long-text.test.ts` puts one long word in the parts that show people's own text and checks that it stays inside a phone screen. Add a component there when it shows such text.
- A change to a component that React has changes React too. `packages/css/frameworks.test.ts` fails when a new component has no React version, and when a test in the Solid test file of a component has no test of the same name in React's. Put a test that one render can show in `@culmen/conformance`, which both run. Name a test that only Solid needs, or that React covers in another way, in the list of that file.
- `packages/css/specs.test.ts` checks every spec against the rest of the repository: it has a stylesheet, a conformance suite, a Solid folder and a story, it says when to use the component, its CSS variables are defined, and it names a part for every element class in its markup.
- Performance tests are `*.perf.test.tsx` files. They run in their own Chromium project with the frame rate limit and vsync turned off, so a frame paints as soon as its work is done, after every other project has finished, and retry twice. `commands.throttleCPU(rate)` slows the CPU and `commands.countDOM()` counts nodes and listeners after a garbage collection. Assert a budget only where the measured numbers leave room for a shared machine, and report the rest with `annotate`.
- The Nightly workflow runs the full suite and the screenshot tests on `main` each night, in the same container as a release. It never holds up a merge. A failure opens an issue, or adds a comment to the one that is open.
- Screen reader tests are in `packages/conformance/screen-reader`. They press real keys in NVDA on Windows and check the words that a person needs to hear, not the exact sentence. `pnpm check` and `pnpm test` leave them out. Run the Screen reader workflow on demand and before a release. Its summary lists every key and what NVDA said, so read it after a change to roles, names or live regions. On Windows, `pnpm test:screen-reader` runs them after `guidepup setup` and `guidepup install`.
- Shared conformance tests live in `@culmen/conformance` and run against the rendered DOM. Each framework binding runs them by passing a render function. `@culmen/css` runs them against the markup in the spec, skipping only the behavior that needs JavaScript, and every binding must render exactly that markup. They check axe-core in light and dark mode for every prop value in the spec.

## Solid 2

- `pnpm install` links Solid's own agent skills into `.claude/skills`. Read `solid-2.0` before writing Solid code: Solid 2 differs from Solid 1 and from React.
- Never key a list of objects by the object, because an app that refreshes its data passes new objects. Give `For` a `keyed` function that returns the item's id or value, or `keyed={false}` when it has none, and read the item as an accessor. In a live region, a list whose items have no id goes through `keepEqualItems` from `@culmen/core` and is keyed by the object instead, because by position every row changes when the first one leaves, and a screen reader reads them all again. Pass a value that is computed again on each change, such as parsed text, through `keepEqual` from `@culmen/core`. `packages/solid/src/story-support/test-same-data.tsx` gives every story an equal copy of its data and fails when an element is replaced.
- Load a part that only some apps or some presses need, such as a menu, with `import()`, and keep a press or key that arrives while it loads.

## Commits

One commit holds one coherent change that a reader can review and understand alone. Do not bundle unrelated changes.

```
feat(button): add loading state

Why: Forms need to show a pending submit without layout shift.
What: Button accepts a loading prop and exposes data-loading.
How: The spinner overlays the label, which keeps its width.
Evidence: 14 tests pass. Button is 1.8 kB gzip, under the 2 kB budget.
```

- The subject reads `type(scope): summary`, in the imperative, in at most 72 characters.
- The type is one of `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build` or `chore`.
- The body has `Why`, `What`, `How` and `Evidence` lines. Evidence cites tests you ran and measurements you took.
- A message carries no tool attribution: no co-author trailer for a coding agent or bot, no session link and no generated-by line.
- The commit-msg hook rejects a message that breaks these rules.

## Releases

- A change to a published package includes a changeset from `pnpm changeset`. Changesets sets versions and writes changelogs.
- `@culmen/tokens`, `@culmen/icons`, `@culmen/css`, `@culmen/core`, `@culmen/solid`, `@culmen/react`, `@culmen/mcp` and `@culmen/test` form one fixed group and always share a version.
- A release is a pull request whose only change is the output of `pnpm changeset version`.
- Merging that pull request tags the release. The Release workflow starts when a push to `main` changes `packages/core/package.json`, and stops there when the version already has its `vX.Y.Z` tag. Otherwise it builds, runs the full test suite and pushes the `v` tag. It fails when `main` holds a changeset that the version leaves out, so nothing else merges between the version pull request's last rebase and its merge. When a run fails on something that does not repeat, run its failed job again. After a fix that needs no changeset, start the workflow by hand on `main`. A fix with a changeset needs a new version pull request.
- Publishing to npm starts only by hand, on the tag: `gh workflow run release.yml --ref vX.Y.Z`. It publishes any package version not yet on npm, with provenance through npm trusted publishing, and pushes the per-package tags. It can run long after the tag, also when `main` has moved on. Publish the tags in order, because npm marks the version published last as the latest. The repository holds no npm token.

## Pull requests

- Every change reaches `main` through a pull request.
- A pull request may bundle related changes, with one concern per commit. Split off a change that is risky or likely to wait.
- Pull requests merge with a merge commit. Do not squash or rebase-merge.
- Rebase a pull request branch onto `main` before it merges, and push it with `--force-with-lease`. `main` never takes a force push.

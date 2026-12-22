# @culmen/core

## 0.3.0

### Minor Changes

- ac3fe8c: ApprovalRequest says whether an action can be undone with `undo`, and offers a way to send the agent back with `onRevise`. **Behavior change:** a high-risk request now calls `onApprove` on the second press. The first press asks the person to check the details, and a double click or a held Enter does not count as the second. The request goes back to the first press when focus leaves the button or the request changes.
- 67dd47a: CommandPalette opens and closes with no animation, because people use it many times a day.
- 6a9bc9e: Add `a2uiMediaUrl` to `@culmen/core/adapters/a2ui`. It returns the URL to load for an agent's image, video or audio only when a policy of allowed origins, or a function, permits it.
- 7b55dcc: `resolveA2uiNode` takes a third argument, `pending`. When it is true, a component that is referenced but has not arrived resolves to a node with `pending: true` instead of being left out. Every `A2uiNode` now carries `pending`. The A2uiSurface spec gains `streaming`.
- 807fa8e: Add the ActivityLog spec as `@culmen/core/specs/activity-log`.
- 73cbe0a: Add the AgentStatus spec as `@culmen/core/specs/agent-status`.
- d439afa: `alertIcons` names the status icon for each Alert variant, and the Alert spec draws it in a new `icon` part.
- a23f81c: Add a framework-free attachment model. `Attachment` describes one attached file with an optional upload `status` (`"uploading"`, `"ready"` or `"error"`), `progress` from 0 to 1 and an `error` reason. `checkAttachments(files, attached, { accept, maxSize, maxFiles })` splits files into accepted and rejected ones, with the reason `"type"`, `"size"` or `"count"`; `accept` takes the grammar of the HTML `accept` attribute. `formatFileSize(bytes, locale)` writes a size such as "1.5 kB" in the locale, rounding the way FileUpload does. New `attachments.*` messages name the list, its remove buttons, upload states and rejections.
- d671f5c: Add the Attachments spec as `@culmen/core/specs/attachments`: a list of files attached to a prompt, with each file's kind, name, size or upload state, a progress bar while it uploads and a remove button.
- 21f4a15: Add `blocks` and the `BlockSpec` type: each block of the Solid Storybook with its name, a one-line summary and the components it composes.
- 512b48b: Add the Branch spec as `@culmen/core/specs/branch`.
- cc587d7: The Button spec adds a `danger` prop, written as `data-danger`, and an `icon` part for a leading or trailing icon.
- a315ae1: The Calendar spec draws its previous and next buttons with chevron icons.
- 907ad5c: Add `ChangeDetails`, which says why a value changed (`reason`), how it was changed (`source`), which agent changed it (`agentId`) and lets the app refuse it (`cancel`). `createChange` makes one, `changeAs` credits the changes Culmen components report while a function runs to one agent, and `changedBy` reduces the source to `"person"`, `"agent"` or `"app"`.
- a8cd8fe: Add the Checkpoint spec as `@culmen/core/specs/checkpoint`.
- 72e6b71: The CommandPalette spec adds a search icon beside the input, in new `search` and `icon` parts.
- 66d8fd4: CommandPalette takes `query`, `defaultQuery`, `onQueryChange`, `pages`, `defaultPages` and `onPagesChange`, so an application can own the search text and the open sub-pages. The spec lists its controllable state.
- acb3ab5: The MessageActions and CodeBlock specs render their actions as small ghost icon buttons: copy, which turns to a check once copied, refresh, like and dislike. Each label moves from the button text to its `aria-label`.
- d47a4bb: `createDataTable` passes `ChangeDetails` as the second argument of its callbacks, and a refused change leaves the table as it was. `change(details, run)` gives the changes that `run` makes their details. `onPaginationChange` replaces `onPageChange` and `onPageSizeChange`, so one change of the page and its size is accepted or refused as a whole.
- cea1ae4: `@culmen/core/data-table` can filter rows with the shared filter format and group them by a column. The DataTable spec adds parts for the toolbar, groups and actions on selected rows.
- 11b2efb: DatePicker and DateRangePicker take `open`, `onOpenChange`, `month` and `onMonthChange`, so an application can own whether the calendar is open and which month it shows. Their specs list the controllable state.
- 2adfc15: Add the DateRangePicker spec as `@culmen/core/specs/date-range-picker`.
- d4cc0a2: Add the DescriptionList spec as `@culmen/core/specs/description-list`.
- 1330b20: The Dialog spec adds a `dismiss` part, a close button in the top corner that comes last in the tab order. Messages add `dialog.close`.
- c010bf2: Add the DiffView spec as `@culmen/core/specs/diff-view`, and `parseDiff`, which turns a unified diff into numbered lines with the totals of added and removed lines.
- b94f0a7: Reasoning, ToolCall and Sources take `open`, `defaultOpen` and `onOpenChange`, so an application can own whether they are expanded. A controlled `open` returns to its value after the user toggles it, until the application changes it. Their specs list the controllable state.
- 0bbb13c: Add the ErrorSummary spec as `@culmen/core/specs/error-summary`, and the message `errorSummary.title`.
- 872e417: Add the FileChanges spec as `@culmen/core/specs/file-changes`.
- 4c272a8: Add the FileIcon spec as `@culmen/core/specs/file-icon`.
- d4db883: The FileUpload spec adds an upload icon in the drop zone and a file type icon for each listed file, in new `icon` and `fileIcon` parts.
- 6c64522: Add the FileUpload spec as `@culmen/core/specs/file-upload`.
- 2f3fcfe: Add the FilterBar spec as `@culmen/core/specs/filter-bar`, its messages, and helpers in `@culmen/core/filter` that describe a field, change its filter and turn a filter into text.
- 62c0c2b: Add one filter format, `GridFilter` with `matchesFilter` and `matchesFilters`, as `@culmen/core/filter`, and `urlFilters` in `@culmen/core/url-state` to keep a list of filters in the URL.
- bc99bda: Add `@culmen/core/engines/grid`. `RowSource` is the one way a grid asks for rows and saves edits, whether they live in memory or on a server. Each edit carries the version of the row it started from, so a newer value is reported as a conflict and never overwritten. `createMemoryRows` makes a source from an array.
- b2384ac: Add `createInlineCompletion(provider, { delay })`, a framework-free controller for ghost text that continues a prompt. Call `update(value, allowed)` on every edit with whether a completion may show now. It clears the completion, aborts the request in flight and, once edits pause for `delay` (250 ms by default), asks the provider for the text that follows `{ text, value }`, with an `AbortSignal`. It keeps at most one request in flight, never shows a result for text that has changed since the request started, shows nothing for whitespace, and stays empty when the provider throws or rejects. Typing that matches the completion keeps the rest of it. `accept()` returns the whole completion, `acceptWord()` the next word with the whitespace and punctuation before it, split with `Intl.Segmenter` so it works for languages written without spaces. `dismiss()` hides it until the text changes, `current()` and `subscribe(listener)` read it, and `dispose()` stops everything.
- 57a1dcd: Add the LinkList spec as `@culmen/core/specs/link-list`.
- dfb096f: The Menu spec adds an `icon` part for a decorative icon that leads an item or a submenu trigger.
- 70d834e: An app ships only the built-in text of the components it uses, instead of the whole message catalog. Each component's messages are exported on their own, such as `codeBlockMessages`, and `translateGroup` reads one group. `messages`, `createTranslator` and `LocaleProvider` work as before.
- 9d99563: Add the Meter spec as `@culmen/core/specs/meter`.
- c4626a1: Add the PasswordField spec as `@culmen/core/specs/password-field`, and the `passwordField.show` message.
- c6e9a4e: `pastePolicy(text, { maxPasteLength })` says whether pasted text goes in as `"text"` or becomes an `"attachment"`: only text longer than `maxPasteLength` does, and without a limit every paste stays text. The PromptEditor spec documents pasting, and the `promptEditor.pastedFile` and `promptEditor.pastedAsFile` messages name the file and say it was attached.
- 93fe402: The PromptEditor spec documents its inline completion: the `completion` and `completionText` parts, Tab, Control+ArrowRight and Escape for a completion, and the `promptEditor.completion` and `promptEditor.completionInserted` messages that describe a suggestion and say what was inserted.
- 1361086: `promptLength(value)` counts a prompt's places, one for each character of text and one for each token. The PromptEditor spec documents ArrowUp and ArrowDown through earlier prompts.
- 28915e5: The PromptEditor spec documents suggestions before typing: the `suggestions` part, shown while nothing is typed or attached and no reply streams, and the `promptEditor.suggestions` message that names the group.
- dce60b0: Add the PromptEditor spec as `@culmen/core/specs/prompt-editor`, and `promptEditor.*` messages that name its mention and command lists, describe tokens to screen readers by type and state, count the options shown and say when they load.
- 408bb5e: The PromptInput spec lists its attached files with Attachments: the `files`, `file`, `fileName` and `remove` parts give way to one `attachments` part, and a new `error` part says why files were turned away.
- b5ccf28: Rename `PromptSuggestion` to `PromptOption`, `filterPromptSuggestions` to `filterPromptOptions` and `insertPromptSuggestion` to `insertPromptOption`. An option is one item in a command or mention menu; a suggestion is a whole prompt, as in Suggestions. The PromptInput spec's parts are now `options`, `option`, `optionLabel` and `optionDetail`, and the message key is `promptInput.options`.
- 86ba254: The PromptInput and PromptEditor specs render the send button as a solid IconButton with the arrow-up icon, named Send, which turns to the stop icon, named Stop, while a reply streams. `submitLabel` is no longer a text slot.
- 9020c5f: Add a framework-free prompt value: `PromptValue` is text and `PromptToken`s (`type`, `value`, `label` and an optional `"pending"` or `"unresolved"` status) in order. `promptToText(value)` writes it as text with each token as `[@label](type:value)`, the format UI SDK's token input copies and parses. `isPromptEmpty(value)` is true for whitespace and no tokens. `canSubmitPrompt({ empty, attachments, streaming, disabled })` is the one rule for when a prompt can be sent: never while a reply streams or the prompt is disabled, never while a file is still uploading or failed, and only with text or a file. `matchesPromptOption(option, query)` is the rule `filterPromptOptions` applies to each option, and `describeRejections(rejected, limits, t, locale)` writes the one line that says why files were turned away.
- b3c72a8: The Question spec gains an Other option with a field for a typed answer and a note field. Add the `QuestionAnswer` type and the `question.other`, `question.otherAnswer` and `question.note` messages.
- 5242f18: Add the Question spec as `@culmen/core/specs/question`.
- 1681324: Add `@culmen/core/engines/runs`, one event log for agent runs from any protocol. `createRunLog` orders events, drops repeats after a reconnect, replays the state at any moment and keeps what an agent reports apart from what a person decides. `openRequests` lists what still needs an answer.
- 0f7be7f: Add the SegmentedBar spec as `@culmen/core/specs/segmented-bar`.
- 14e8254: Add the Shimmer spec as `@culmen/core/specs/shimmer`.
- 187e34e: Add the ShortcutList spec as `@culmen/core/specs/shortcut-list`.
- f340dee: Add the Sparkline spec as `@culmen/core/specs/sparkline`, and `sparklinePaths` in `@culmen/core/sparkline`, which turns a list of numbers into the paths it draws.
- af174c8: Replace `tier` with `category` in `ComponentSpec`. The `Tier` type is gone. `@culmen/core` exports `categories`, which lists each category in order with its label, its group and the test a component meets to belong to it, and the `Category` type of its keys. Every spec sets `category` to one of `foundations`, `actions`, `forms`, `navigation`, `overlays`, `data-display`, `feedback`, `layout`, `ai` or `agentic`.
- 633ad67: A component spec can list its data props in `data`, such as labels and items, and what an agent can do with it in `actions`, each with its inputs and its effect. The 18 fields list their data. The agent docs gain Data and Actions sections, and `check_plan` reports a missing label or a wrong item. `checkData` and `checkAction` in `@culmen/core` check values against a spec.
- a5f5442: A `ComponentSpec` can list `exports`, the names to import when they differ from the component's name, as Toast does with `Toaster` and `toast`.
- ff988d9: Add the SplitView spec as `@culmen/core/specs/split-view`.
- 67d6d3d: The Stat spec adds an `icon` part for the trend of a change.
- 2256c38: Add the Stat spec as `@culmen/core/specs/stat`.
- b51899a: `planStepIcons`, `toolCallIcons` and `agentStatusIcons` name the icon for each state, and `agentStatusStates` lists the AgentStatus states. The Plan, ToolCall and AgentStatus specs render a status icon from the shared sprite: a spinner while work runs, then success, error, pending, blocked, pause, circle or dashed circle. AgentStatus's `dot` part is now `icon`, and its `--culmen-agent-status-dot-*` variables are now `--culmen-agent-status-icon-size` and `--culmen-agent-status-icon-color`.
- ed34ab1: Add the Stepper spec as `@culmen/core/specs/stepper`, and the messages `stepper.label` and `stepper.completed`.
- 2eeca38: Add `storyTitle`, which returns the Storybook title of a spec from its category.
- 2884a61: Add the TanStack Form adapter as `@culmen/core/adapters/tanstack-form`: `fieldProps` and `checkedProps` map a form-core field to the props of a Culmen field, and `formErrors` lists a form's errors for ErrorSummary once a submit was attempted.
- 40db02f: Add the TerminalOutput spec as `@culmen/core/specs/terminal-output`, and `parseAnsi`, which splits terminal output into text segments with their color, bold and dim state.
- becb6fe: Add the TimeField spec as `@culmen/core/specs/time-field`.
- 72716ad: `toastIcons` names the status icon for each toast type, and the Toast spec draws it in a new `icon` part.
- 4ed4efc: Add the Tree spec as `@culmen/core/specs/tree`.
- 07602d8: DataTable takes `sort`, `page`, `pageSize` and `selection` to control its view state, so an application can keep it in a link, and `defaultPage` and `defaultSelection` to set where it starts. The DataTable spec lists this state, and `createDataTable` returns `control` and `update` in place of `updateDataTable` and `dispose`.
- ef58e77: **Behavior change:** `fieldProps` from the TanStack Form adapter shows a field's error after the first submit instead of while the person types, and clears it as soon as the value is valid. Pass `{ showErrors: "blur" }` to also show it once the person leaves the field.
- fa4c5d5: LinkList takes `virtual`, which lets the browser skip layout and paint of rows out of view in a long list. The rows stay in the page for search and screen readers. `--culmen-link-list-row-size` sets the size a row is taken to have before it is first shown.
- 007c707: Spinner and Skeleton stay invisible for the first 300 ms, set by the new `--culmen-duration-loader-delay` token, so a short wait shows no flicker. `createLoading` in `@culmen/solid/loading` keeps a loader that has appeared on screen for at least 300 ms. The `culmen` skill says when to use it.
- 670220b: A source can carry a `quote`, the passage that supports the answer. Sources shows it under the link, and InlineCitation previews it on hover and keyboard focus when given the `source`. **Behavior change:** Sources starts open. Pass `defaultOpen={false}` to start it closed.
- ac233b3: A component spec can list its controllable state in a `state` field, and the agent docs gain a State section that names the prop, its initial-value prop and its change callback.
- 80308b7: Add `@culmen/core/url-state`, codecs and helpers that keep a value in a URL search param, and `createUrlState` in `@culmen/solid/url-state`, which binds a component's controlled props to that param for apps without a router. The `culmen` skill explains how to deep-link component state.

### Patch Changes

- d35c3e2: The AppShell skip link moves focus to the main content without changing the URL, so an app that keeps its state in the hash, or a hash router, keeps its place.
- 6a003c9: `resolveA2uiNode` stops at `a2uiDepthLimit`, 64 levels, so a very deep tree from an agent no longer overflows the stack.
- 617a4d9: The Question spec gives the typed Other answer a pattern, so an answer of only spaces is not accepted.
- bf1c3a5: List the parts that the Button, Chart, InputGroup, NativeSelect and RadioGroup specs already rendered in their markup but did not name.
- e4c5a7a: Specs of the components with controllable state now list it, so the agent docs show which props an app can keep in a link.

## 0.2.0

### Minor Changes

- c49b310: A2UI Icon draws its named icons. `@culmen/core/adapters/a2ui` exports `a2uiIcons`, which maps each of the 54 icon names in the A2UI basic catalog onto a Culmen icon name, and `a2uiIcon(name)`, which returns the Culmen name or `undefined`. A2uiSurface renders a named icon as a decorative `Icon` from the sprite (load `@culmen/css/icon.css` and set the sprite with `IconProvider`), and still draws an `svgPath` icon inline.
- 9b1255b: Add Calendar: a grid of days that picks a date, several dates or a range, across one or more months. Its spec is `@culmen/core/specs/calendar`, its stylesheet `@culmen/css/calendar.css` (used with `button.css`), and `@culmen/solid/calendar` exports `Calendar`, with keyboard navigation, locales and date rules from UI SDK.
- f9818af: Add Carousel: slides shown a page at a time with native scrolling, Previous and Next, indicators as a tablist, the arrow keys, looping and rotation that stops on focus. The spec is `@culmen/core/specs/carousel`, the stylesheet `@culmen/css/carousel.css`, and the Solid component `@culmen/solid/carousel`, built on UI SDK carousel.
- 964dbe8: Add pie and donut charts: `kind="pie"` and `kind="donut"` on Chart draw one series as up to six slices, with a legend of categories, a tooltip on hover or with the arrow keys, and the data table.
- 6a82d96: Chart adds `kind="radar"`, a polygon per series over rings and labelled spokes, and `kind="radial"`, one ring per category on a track. Chart layouts gain `center`, `rings` and `spokes`, slices gain `track`, categories gain `y`, and `nearestCategory` takes an optional `y`.
- 5b3819c: Add Chart: bar, line and area charts, grouped or stacked, drawn as SVG with a legend, a tooltip that follows the pointer and the arrow keys, a live announcement and a data table. Geometry is framework-free in `@culmen/core/chart` on d3-scale and d3-shape; colors are the new `--culmen-color-chart-1` to `-6` tokens. The spec is `@culmen/core/specs/chart`, the stylesheet `@culmen/css/chart.css`, and the Solid component `@culmen/solid/chart`.
- 9341522: Add Combobox: a text input inside a Field that filters a list of options as the user types, built on UI SDK combobox, with a button that shows the whole list and a message when nothing matches. The spec is `@culmen/core/specs/combobox`, the stylesheet `@culmen/css/combobox.css` (used with `field.css`), and the Solid component `@culmen/solid/combobox`, with `items`, `value`, `defaultValue` and `onValueChange`.
- bd66785: Add CommandPalette: a modal search over the app's commands, built on UI SDK dialog and command. It opens with an optional keyboard `shortcut`, ranks commands as the user types, shows groups, separators, disabled commands and shortcut hints, opens pages of sub-commands, and closes after `onAction` runs. The spec is `@culmen/core/specs/command-palette`, the stylesheet `@culmen/css/command-palette.css`, and the Solid component `@culmen/solid/command-palette`, with `items`, `open`, `defaultOpen`, `onOpenChange` and `inline`.
- 0961f3b: Add the VisuallyHidden and LiveRegion specs under `@culmen/core/specs`.
- d6029eb: Add `formatDate` to `a2uiBasicFunctions`, `a2uiBasicActions` with `openUrl`, and `runA2uiLocalAction` for buttons whose action is a client-side function call. `openUrl` opens only http, https, mailto and tel links.
- fc51a35: Run A2UI v0.9 function calls and checks. `a2uiBasicFunctions` implements required, regex, length, numeric, email, and, or, not, formatString, formatNumber, formatCurrency and pluralize. `resolveA2uiNode(surface, functions?)` resolves calls in props and lists each node's failed check messages as `errors`; `createA2uiAction` takes the same functions. Unknown functions still resolve to undefined.
- c2383a1: Resolve the components that A2UI Tabs and Modal refer to by id into `slots` on each resolved node, and name the new A2uiSurface parts for icons, media, tabs, modal triggers and choice groups.
- 3e4554f: Add the A2uiSurface spec as `@culmen/core/specs/a2ui-surface`.
- 6667d01: Add the A2UI v0.9 processor as `@culmen/core/adapters/a2ui`: `applyA2uiMessage` keeps surfaces, `resolveA2uiNode` resolves a component tree against the data model, and `createA2uiAction` builds the action message for the agent.
- 522095c: Add the Accordion spec as `@culmen/core/specs/accordion`.
- c23c0d3: Add the `ChatMessage` and `MessagePart` types, and the AG-UI adapter as `@culmen/core/adapters/ag-ui`: `applyAgUiEvent` folds AG-UI events into chat messages.
- 21acd6a: Add the Alert spec as `@culmen/core/specs/alert`.
- dd386ca: Add the AppShell spec as `@culmen/core/specs/app-shell`.
- 1f86c12: Add the Avatar spec as `@culmen/core/specs/avatar`.
- 2e6697e: Add the Badge spec as `@culmen/core/specs/badge`.
- 7495b51: Add the Breadcrumb spec as `@culmen/core/specs/breadcrumb`.
- daba444: Add the ButtonGroup spec as `@culmen/core/specs/button-group`.
- 44cc2de: Add the Card spec as `@culmen/core/specs/card`.
- c513d32: Add the CodeBlock spec as `@culmen/core/specs/code-block`.
- 3b91a70: Add the Collapsible spec as `@culmen/core/specs/collapsible`.
- 10e7e00: Add the `virtual` prop to the Conversation spec, reflected as `data-virtual`, with the `--culmen-conversation-turn-size` variable.
- e61810c: Add `windowConversation`, which picks the turns near the view from measured sizes, and the ConversationWindow spec as `@culmen/core/specs/conversation-window`.
- b8261fe: Add the Empty spec as `@culmen/core/specs/empty`.
- 48bb5c7: Add `highlightCode`, a dependency-free tokenizer for common languages (C-like, Python and shell-like, SQL, JSON, CSS and HTML families), and the `CodeHighlighter` type for plugging in another highlighter.
- ad3da40: Add the InlineCitation spec as `@culmen/core/specs/inline-citation`.
- e29e130: Add the Item spec as `@culmen/core/specs/item`.
- 9a5c1d0: Add the Kbd spec as `@culmen/core/specs/kbd`.
- 227a1d2: Add the Stack, Grid and Container specs under `@culmen/core/specs`.
- a9b97c5: Add the Link and IconButton specs under `@culmen/core/specs`.
- 44c573d: Add the Menubar spec as `@culmen/core/specs/menubar`.
- 0eb35df: Add the MessageActions spec as `@culmen/core/specs/message-actions`.
- c001abe: Add the typed message catalog `messages`, with `formatMessage`, `createTranslator` and `translate`, so every built-in string has a key and plural forms follow the locale. `reasoningLabel` takes an optional translator.
- 828e01a: Add the NavigationMenu spec as `@culmen/core/specs/navigation-menu`.
- 03c1be5: Add the Pagination spec as `@culmen/core/specs/pagination`.
- dbb1e28: Add `planStepStatuses`, `planStepLabels` and the `PlanStep` type, and the Plan spec as `@culmen/core/specs/plan`.
- 38702c9: Add the Progress spec as `@culmen/core/specs/progress`.
- 53992c4: Add `findPromptTrigger`, `filterPromptSuggestions` and `insertPromptSuggestion` for slash commands and mentions in a prompt, and name the PromptInput parts for attachments, model choice and suggestions.
- 3f332ea: Add the Resizable spec as `@culmen/core/specs/resizable`.
- 02ccf86: Add the ScrollArea spec as `@culmen/core/specs/scroll-area`.
- d8d96ce: Add the Separator spec as `@culmen/core/specs/separator`.
- 27e7d74: Add the Sidebar spec as `@culmen/core/specs/sidebar`.
- e4952cf: Add the Skeleton spec as `@culmen/core/specs/skeleton`.
- 9ffb7e9: Add `sourceLink` and the `Source` type, and the Sources spec as `@culmen/core/specs/sources`.
- afcf448: Add the Spinner spec as `@culmen/core/specs/spinner`.
- a9356ec: Add the Suggestions spec as `@culmen/core/specs/suggestions`.
- 854d1c5: Add the Table spec as `@culmen/core/specs/table`.
- 8c4aad9: Add the TanStack AI adapter as `@culmen/core/adapters/tanstack-ai`: `fromTanStackMessages` maps TanStack AI messages to chat messages.
- 4ebdcc6: Add the Text and Heading specs as `@culmen/core/specs/text` and `@culmen/core/specs/heading`.
- d9dffac: Add `themeScript`, which returns the inline script that applies the stored color mode before first paint, with `themeModes`, `resolveThemeMode`, `applyThemeMode` and `themeStorageKey`.
- 2c0775c: Add the ToggleGroup spec as `@culmen/core/specs/toggle-group`.
- 52fdfcd: Add the Toggle spec as `@culmen/core/specs/toggle`.
- 3dc3638: Add the Toolbar spec as `@culmen/core/specs/toolbar`.
- 70fe98a: DataTable takes `pageSizes` and shows a rows-per-page select in its footer, announces the change and reports it through `onPageSizeChange`.
- 3a0d5d9: Add DataTable: a Table with sortable columns, row selection with a mixed select-all checkbox, pages through Pagination, an empty row and live announcements of sort and page changes. Its state is framework-free in `@culmen/core/data-table` on `@tanstack/table-core`, with a manual mode for server-side sorting and paging. The spec is `@culmen/core/specs/data-table`, the stylesheet `@culmen/css/data-table.css` (with `table.css`, `checkbox.css` and `pagination.css`), and the Solid component `@culmen/solid/data-table`.
- 49dd051: Add DatePicker: a date input in a Field with a button that opens a Calendar in a popover. It reads a date typed in the page's language and submits it as an ISO date. Its spec is `@culmen/core/specs/date-picker`, its stylesheet `@culmen/css/date-picker.css` (used with `button.css`, `field.css` and `calendar.css`), and `@culmen/solid/date-picker` exports `DatePicker`.
- 0b6acbb: Add Drawer: a panel that slides in from the right, left, bottom or top edge. Its spec is `@culmen/core/specs/drawer`, its stylesheet `@culmen/css/drawer.css`, and `@culmen/solid/drawer` has `Drawer.Root` (with `side`), `Trigger`, `Content`, `Title`, `Description` and `Close`, with focus handling and swipe to dismiss from UI SDK.
- c9b8607: Add HoverCard: a preview of what a link points to, shown when the pointer rests on the link or keyboard focus stays on it. Its spec is `@culmen/core/specs/hover-card`, its stylesheet `@culmen/css/hover-card.css`, and `@culmen/solid/hover-card` has `HoverCard.Root`, `Trigger` (a link) and `Content`, with `side` and `align`.
- 83314c7: Add Icon and the `@culmen/icons` package. `@culmen/icons` exports 246 semantic icon names as `iconNames` and the `IconName` type, and ships `@culmen/icons/sprite.svg`, one sprite of Tabler Icons outline glyphs with a symbol per name (9.6 kB gzip). Icon's spec is `@culmen/core/specs/icon`, its stylesheet `@culmen/css/icon.css` sizes it to the text in three sizes and paints it with the text color, and `@culmen/solid/icon` exports `Icon` and `IconProvider`, which sets the sprite URL once. An Icon needs either a `label`, which makes it an image, or `decorative`, which hides it from assistive technology.
- 4be2c56: Add InputGroup: a text input inside a Field with `start` and `end` addons, such as a prefix, a unit or a button, joined into one bordered control in three sizes. Addons describe the input, and pressing a text addon focuses it. The spec is `@culmen/core/specs/input-group`, the stylesheet `@culmen/css/input-group.css` (used with `field.css`), and the Solid component `@culmen/solid/input-group`, with `value`, `defaultValue` and `onValueChange`.
- f8e5835: Add `Menu.ContextTrigger` to `@culmen/solid/menu`: an area that opens its menu at the pointer on right-click or long press, and on Shift+F10 from a control inside it, as a context menu.
- f5f3c4e: Add submenus to Menu: `Menu.Sub`, `Menu.SubTrigger` and `Menu.SubContent` in `@culmen/solid/menu`. A submenu opens beside its trigger on hover, click or ArrowRight, closes with ArrowLeft, and `menu.css` marks its trigger with a chevron that flips in right-to-left layouts.
- 245ea63: Add NativeSelect: the browser's own select inside a Field, styled to match Select, in three sizes, with an optional placeholder. It works without JavaScript and uses the platform picker on phones. The spec is `@culmen/core/specs/native-select`, the stylesheet `@culmen/css/native-select.css` (used with `field.css`), and the Solid component `@culmen/solid/native-select`, with `items`, `value`, `defaultValue` and `onValueChange`.
- 4986e56: Add NumberField: a number input inside a Field, built on UI SDK number input, with step buttons, arrow and Page keys, limits, and `Intl.NumberFormat` formatting that still submits the plain number. The spec is `@culmen/core/specs/number-field`, the stylesheet `@culmen/css/number-field.css` (used with `field.css`), and the Solid component `@culmen/solid/number-field`, with `value`, `defaultValue` and `onValueChange`.
- 9753955: Add OtpField: a one-time code input inside a Field, built on UI SDK OTP input, drawn as one box per character in groups, that takes typing, paste and the platform's code autofill. The spec is `@culmen/core/specs/otp-field`, the stylesheet `@culmen/css/otp-field.css` (used with `field.css`), and the Solid component `@culmen/solid/otp-field`, with `length`, `groupSize`, `value`, `defaultValue`, `onValueChange` and `onComplete`.
- 42aa29b: Add RangeSlider: two native range inputs on one track that pick a start and an end that cannot pass each other, inside a fieldset with a legend, help text and an error. Pressing the track moves the nearer thumb. The range is shown beside the track with `Intl.NumberFormat#formatRange`, and each thumb's spoken value is formatted when `format` is set. The spec is `@culmen/core/specs/range-slider`, the stylesheet `@culmen/css/range-slider.css`, and the Solid component `@culmen/solid/range-slider`, with `min`, `max`, `step`, `value`, `defaultValue`, `onValueChange`, `name`, `startLabel` and `endLabel`.
- 48a46c4: Add Slider: a native range input inside a Field with a filled track and the value shown beside it, formatted with `Intl.NumberFormat` when `format` is set. The spec is `@culmen/core/specs/slider`, the stylesheet `@culmen/css/slider.css` (used with `field.css`), and the Solid component `@culmen/solid/slider`, with `min`, `max`, `step`, `value`, `defaultValue` and `onValueChange`. The Field conformance suite now checks `required` only for components that have it.
- b1fa727: Stack toasts: newer toasts sit in front of older ones, which peek out behind, and the stack expands into a list while the pointer or keyboard focus is in it. `Toaster` takes `expanded` to keep the list open. Plain HTML toasts still show as a list.

### Patch Changes

- 9e2be09: `applyAgUiEvent` accepts every event type from `@ag-ui/core`, including `STATE_DELTA`, whose delta is a JSON Patch.
- aa8976a: `highlightCode` looks at most eight spaces or tabs past a word for a call's parenthesis, so a long run of whitespace stays linear.
- df2dcef: `createMarkdownStream` resolves reference-style links whose definition arrives after the link.
- 9f78036: `followScroll` keeps following when content reflows, such as when a web font loads, instead of treating the browser's own scroll adjustment as the reader scrolling away.
- 20d22ef: RadioGroup sets `required` on each of its radios when `required` is true, so a form will not submit until one is checked and the browser reports the missing value.

## 0.1.0

### Minor Changes

- 43cc431: Add AlertDialog: its spec as `@culmen/core/specs/alert-dialog`, its stylesheet as `@culmen/css/alert-dialog.css`, and `AlertDialog.Root`, `Trigger`, `Content`, `Title`, `Description`, `Actions` and `Close` in `@culmen/solid/alert-dialog`. It has the `alertdialog` role and does not close when the page behind it is pressed.
- 6d10110: Add Checkbox: a native checkbox with its label beside the box. The spec is `@culmen/core/specs/checkbox`, the stylesheet `@culmen/css/checkbox.css`, and the Solid component `@culmen/solid/checkbox`, with `checked`, `defaultChecked` and `onCheckedChange`.
- bb4f5b6: Add the ApprovalRequest spec as `@culmen/core/specs/approval-request`.
- b9a0b19: Add scroll following (`followScroll`, `isScrolledToEnd`, `scrollToEnd`) and the Conversation spec as `@culmen/core/specs/conversation`.
- 768fe95: Add the streaming Markdown pipeline as `@culmen/core/markdown` (`parseMarkdown`, `createMarkdownStream`, `repairMarkdown` and the `MarkdownBlock` and `MarkdownInline` node types) and the Markdown spec as `@culmen/core/specs/markdown`.
- cb55c80: Add the Message spec as `@culmen/core/specs/message`.
- 5791565: Publish the framework-free core: `defineSpec`, the spec types and helpers, and the Button spec as `@culmen/core/specs/button`.
- df9f664: Add the PromptInput spec as `@culmen/core/specs/prompt-input`.
- 2e53cc3: Add `reasoningLabel` and the Reasoning spec as `@culmen/core/specs/reasoning`.
- 545a50a: Add the Tabs spec as `@culmen/core/specs/tabs`.
- 6f45bd0: Add the tool-call state machine (`toolCallStates`, `toolCallTransitions`, `advanceToolCall`, `isToolCallSettled`, `toolCallLabels`) and the ToolCall spec as `@culmen/core/specs/tool-call`.
- 9c11fdf: Add Dialog: its spec as `@culmen/core/specs/dialog`, its stylesheet as `@culmen/css/dialog.css`, and `Dialog.Root`, `Trigger`, `Content`, `Title`, `Description`, `Actions` and `Close` in `@culmen/solid/dialog`, with behavior from UI SDK.
- 0e06ce9: Add Field: a visible label, help text and an error message tied to one form control. The spec is `@culmen/core/specs/field`, the stylesheet `@culmen/css/field.css`, and the Solid component `@culmen/solid/field`, which passes the control its id, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `required` and `disabled`.
- ed6dbd1: Add checkbox and radio items to Menu: `Menu.CheckboxItem`, `Menu.RadioGroup` and `Menu.RadioItem` in `@culmen/solid/menu`, which keep the menu open when chosen. `menu.css` draws a check or a dot before each checked item, in forced colors too.
- c057d14: Add Menu: its spec as `@culmen/core/specs/menu`, its stylesheet as `@culmen/css/menu.css`, and `Menu.Root`, `Trigger`, `Content`, `Item`, `Group`, `GroupLabel` and `Separator` in `@culmen/solid/menu`, with keyboard navigation and typeahead from UI SDK.
- 41f32a7: Add Popover: its spec as `@culmen/core/specs/popover`, its stylesheet as `@culmen/css/popover.css`, and `Popover.Root`, `Trigger`, `Content`, `Title`, `Description` and `Close` in `@culmen/solid/popover`, placed beside its trigger by UI SDK.
- 3748945: Add RadioGroup: one choice from a list of native radio buttons inside a labelled fieldset, stacked or in a row, with help text and an error message. The spec is `@culmen/core/specs/radio-group`, the stylesheet `@culmen/css/radio-group.css`, and the Solid component `@culmen/solid/radio-group`, with `items`, `value`, `defaultValue` and `onValueChange`.
- 248ed35: Add Select: choose one value from a popup list, inside a Field with its label, help text and error, in three sizes. The spec is `@culmen/core/specs/select`, the stylesheet `@culmen/css/select.css` (used with `field.css`), and the Solid component `@culmen/solid/select`, built on UI SDK select, with `items`, `value`, `defaultValue`, `onValueChange`, `placeholder` and `name`.
- 1316eba: Add Switch: a setting that turns on or off at once, rendered as a native checkbox with the switch role. The spec is `@culmen/core/specs/switch`, the stylesheet `@culmen/css/switch.css`, and the Solid component `@culmen/solid/switch`, with `checked`, `defaultChecked` and `onCheckedChange`.
- e340d5e: Add TextArea: a multi-line input inside a Field, in three sizes, that resizes vertically. The spec is `@culmen/core/specs/text-area`, the stylesheet `@culmen/css/text-area.css` (used with `field.css`), and the Solid component `@culmen/solid/text-area`, with `value`, `defaultValue` and `onValueChange`.
- 8d8dd86: Add TextField: a single-line input inside a Field, in three sizes. The spec is `@culmen/core/specs/text-field`, the stylesheet `@culmen/css/text-field.css` (used with `field.css`), and the Solid component `@culmen/solid/text-field`, with `value`, `defaultValue` and `onValueChange`.
- bc8ca09: Add Toast: its spec as `@culmen/core/specs/toast`, its stylesheet as `@culmen/css/toast.css`, and `Toaster`, `toast` and `createToaster` in `@culmen/solid/toast`, with queueing, timers and announcements from UI SDK.
- 3b7624a: Add Tooltip: its spec as `@culmen/core/specs/tooltip`, its stylesheet as `@culmen/css/tooltip.css`, and `Tooltip.Root`, `Trigger` and `Content` in `@culmen/solid/tooltip`, shown on hover and keyboard focus by UI SDK.

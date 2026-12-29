# @culmen/core

## 0.8.0

### Minor Changes

- 2e458ab: When an A2UI message holds a component that is not valid, `receiveA2uiMessage` leaves out only that one and keeps the others. The reply is still an error, and says what to send again. To refuse the whole message, as A2UI's strict mode does, call `readA2uiMessage` first and send its error. The tool of `@culmen/mcp` that writes a surface as source still refuses the whole message.
- 6ea9ffd: `checkGenerativeMarkdown(response, specs)` from `@culmen/core/adapters/generative-markdown` lists each tag and attribute of a response that GenerativeMarkdown could not use, with its line and what to write instead. Send the messages to the agent to have the response corrected.
- dcfc94a: Add CodeField, a field for writing SQL, formulas, JSON and other code. It colors the code, suggests completions at the cursor and marks problems on their lines.
- ed59878: Add the LogViewer spec as `@culmen/core/specs/log-viewer`, and the logic that searches, filters and formats log lines.
- 5d86ac3: Add the NotificationCenter spec as `@culmen/core/specs/notification-center`, and `@culmen/core/engines/notifications` with its types, the changes that show at once and come back when refused, and the tools for agents.
- 83d551a: Add the NotificationSettings spec as `@culmen/core/specs/notification-settings`. An agent can read which notifications reach the person, and cannot press the checkboxes.
- ed777c1: Add the OrgChart spec as `@culmen/core/specs/org-chart`, and `createOrgChart`, which nests a flat list of people under their managers.
- 463ff3c: Add the PdfViewer spec as `@culmen/core/specs/pdf-viewer`, and the engine behind it as `@culmen/core/engines/pdf`: it draws the pages near the view, searches the file and finds a passage by its words. `@culmen/core/controls` exports `hasCommandKey`, which tells whether Ctrl or Cmd is held.
- fea4df3: `highlightCode` colors spreadsheet formulas with the language `formula`: functions, cell references and field names in brackets.
- ee632e7: `generativeMarkdownGuide` takes `data`, a sentence for each path of data that the app already has, so the agent shows it by its path instead of writing it out. The guide also explains `checks`, which test what a person enters, and names the icons once.
- fe1341c: Name the region that holds the toasts "Notices", and let an app translate it with the text `toast.region` or replace it with `aria-label`. It was "Notifications", which now names the list of a NotificationCenter.

### Patch Changes

- 70b65a4: Keep every group of a Timeline when its events are not in order and a day or month comes back.
- @culmen/icons@0.8.0

## 0.7.0

### Minor Changes

- 4895822: Add ActionGroup, a row of buttons from a list of actions. In a narrow place the main action stays and the rest folds into a More menu.
- 89f396c: ActivityLog shows an UndoDeadline on each entry with `undo`, and reports a press to `onUndo` or `onExtend`. An entry with an `id` keeps its row and its focus when it changes.
- cb5c7e9: ChangeReview takes `staged`, such as the `changes` of an operator, and then follows it, keeps and undoes in it, and shows only while a change waits.
- c4cbd1c: Combobox and the search in Select, ModelPicker and ScopeSwitcher find a name with letters left out, as CommandPalette does, and put an exact match or one at the start first. One or two letters still match only as written.
- c53a96d: Conversation shows a Quote button beside text selected in a message when the app gives it `onQuote`, and passes the text as Markdown. `quotePrompt` puts it before a draft, and PromptEditor then keeps the caret at its place in the draft.
- 657a462: Add the AccessList spec as `@culmen/core/specs/access-list` and its logic as `@culmen/core/engines/access`, which reads pasted email addresses, checks an invitation, keeps the changes of each entry in order and lets an agent draft an invitation.
- 857ce21: Add the AiLabel spec as `@culmen/core/specs/ai-label`, and its text.
- 3e483ab: Add `browserStore`, which keeps a value in the browser's storage and in step between tabs.
- 31ce380: Add the ChangeHistory spec as `@culmen/core/specs/change-history`, and `@culmen/core/engines/history` with the entries it shows. `restorePreview` tells which fields a restore puts back and which stay, and `changeText` writes one change as a sentence. An agent cannot press Restore.
- a896e11: `@culmen/core/picture` turns a chart on the page into a PNG or an SVG with its title, legend, colors and font, in light or dark mode.
- cd0a23f: Each category of a chart layout has a `row`, the place of its row in the data.
- 230268b: Chart layouts gain the `scatter` kind, whose code `loadChartLayout` loads. `chartSpot` finds what is nearest to a point in a chart of any kind.
- 836198a: Chart layouts gain the `waterfall` kind, whose code `loadChartLayout` loads, and Chart has text for its legend and its running total.
- 9db8b7a: `@culmen/core/chart-zoom` works out which rows of a chart a range shows, zooms and moves that range, and follows the wheel, the pointer and the keys on a plot.
- fcaf21f: Add the ChatWidget spec as `@culmen/core/specs/chat-widget`, its messages, and the Support chat block.
- 961b6da: Add the Checklist spec as `@culmen/core/specs/checklist`, `checklistProgress`, which counts the tasks that are done, and `checklist.css`.
- 017d27c: Add the Coachmark spec as `@culmen/core/specs/coachmark`, and `coachmark.css`.
- 686fb08: Add `@culmen/core/engines/columns`, which moves and resizes the columns of a table, and `urlWidths`, which keeps their widths in the address.
- 54de3aa: Add the CommentLayer spec as `@culmen/core/specs/comment-layer`, with `commentTarget` to name the parts of a screen people can comment on and `createCommentPlaces` to line Comments up with them.
- 05af38e: A thread in Comments takes a `target`, and `places` get it as well as the id of the thread. Threads beside a screen also follow what they are about while it is animated or a fold opens.
- 4be820b: Add the CopyButton spec as `@culmen/core/specs/copy-button` and its built-in text.
- 08a6456: Add the DataImport spec as `@culmen/core/specs/data-import`. The import engine says why a file could not be read as `reading.code`, takes a skipped row from its rows, and has the texts of each step in both frameworks.
- 33758f2: Add the DateTimeField spec as `@culmen/core/specs/date-time-field`, and `settleDateTime`, `shownDateTime` and `describeDateTimeProblem` in `@culmen/core/controls`, which turn a date and a time in a time zone into one UTC instant and say what is wrong with it.
- 55ffd85: Add `@culmen/core/engines/export`, which writes the rows of a table to a CSV or Excel file page by page, and `@culmen/core/engines/zip`, which it uses. A DataTable column takes `exportValue` to say what goes into the file.
- 1205be3: Add the FieldList spec as `@culmen/core/specs/field-list`, and its texts as `fieldListMessages`.
- c7e65dd: Add `@culmen/core/engines/form`, the logic of a form without a framework: `defineFields` with the types of its values, `readFormData` for a server, `fieldText`, and a session that holds values, problems, saves, steps, list rows and conflicts, and offers the form to an agent. A field of RequestForm can now say in its own words what is wrong, with `problems`.
- d89e866: Add the Form spec as `@culmen/core/specs/form`. The form engine finishes a save made on change when the form goes away, names the required answers that such a save waits for, and tells the app that nothing is unsaved as soon as `onSave` has the changes. In a conflict it saves an answer over theirs only once the person decides. A list field can name its rows with `rowLabel` and its button with `addLabel`.
- 688f8b2: `parseMarkdown` and `createMarkdownStream` take `headingIds`, a text that starts the id of every heading.
- 5732e00: Add `@culmen/core/engines/import`, the logic of a data import without a framework: it reads CSV and TSV files in slices, matches columns to fields, finds the problems in each row, never guesses an unclear date or number, and sends the rows in batches that are never sent again once the app took them. `separatorOf` is now exported.
- 987a044: Add the JobTray spec as `@culmen/core/specs/job-tray`. A job list tells of endings that come close together once with `tell`, and marks a job that was asked to stop with `isCanceling`. An agent cannot press the buttons of the tray.
- a0964d8: Add `@culmen/core/engines/jobs`, a list of the work that an app does in the background. It follows progress, cancels and retries, holds the page while a job would be lost, can keep ended jobs in the browser, and lets an agent read it.
- 8c7ce72: Add `jsonTree`, `jsonRows`, `jsonSummary` and `writeJson`, which read and write a JSON value for JsonView, and the JsonView spec as `@culmen/core/specs/json-view`.
- 918cf85: Add `loadView`, the LoadState spec as `@culmen/core/specs/load-state` and its built-in text.
- 8fb3f4a: Add `watchMicrophones`, which gives the ids and names of the connected microphones and never asks for permission. The voice engines take a `microphone`.
- b744121: `offerGrid` takes `filtersOf`, which gives the filters in effect for a view, and `changeView`, which applies a sort or a filter to a view. With `recordFilters` and `changeRecordView`, an agent reads and counts only the rows that the search of a RecordList leaves, gets the query with them, and starts at page 1 after a change.
- 80eb6f2: Add `focusHeading`, which moves focus to the title of a page, and the PageHeader spec as `@culmen/core/specs/page-header`.
- aba4831: Add the PeriodPicker spec as `@culmen/core/specs/period-picker` and its text.
- 9b146d6: Add `readPeriod`, `periodOf`, `shiftPeriod`, `periodRange` and `isPeriod`, which read and step through months, quarters and years written as `2026-12`, `2026-Q4` and `2026`.
- 6dd3bfd: Add the PhoneField spec as `@culmen/core/specs/phone-field` and its text. `@culmen/core/phone` reads, groups and shows a phone number with the `libphonenumber-js` build that the app loads.
- 3a66e40: Add the RecordList spec as `@culmen/core/specs/record-list`.
- d2d70e4: Add `@culmen/core/engines/records`, the logic of a list of records without a framework: views that people change, save and keep in the address, search and filters, actions that run on many rows in parts, and rows that load page by page from a source.
- b11c7a0: Add the ReorderList spec as `@culmen/core/specs/reorder-list`, and its messages.
- 2cde2d0: Add `@culmen/core/engines/reorder`, which moves items in a list or a tree. Each function returns the new items and a move that can be undone, and leaves the given items as they are.
- 45f0ccf: Add the RepeatField spec as `@culmen/core/specs/repeat-field`, its text and the text of a rule in words.
- b8c83fe: `@culmen/core/engines/time` reads, writes and describes how an event repeats. `readRepeat` takes RRULE text from RFC 5545, such as `FREQ=WEEKLY;INTERVAL=2;BYDAY=TU`, and returns nothing for a rule it does not cover, so a rule never changes its meaning. `writeRepeat` writes it back, `describeRepeat` puts it in words, `repeatDays` gives its days in a range, and `nextStarts` gives the next times it starts, across months, leap years and daylight saving.
- 0accfa8: Add `sankeyLayout` and `sankeySpot` as `@culmen/core/sankey`, and the Sankey spec as `@culmen/core/specs/sankey`.
- eabc059: `@culmen/core/engines/time` lays out an agenda: `agendaDates`, `layoutAgenda`, `shownAgenda`, `describeAgendaTime` and `formatAgendaDay`. `schedulerViews` and `SchedulerView` name the views of Scheduler, while `scheduleViews` keeps the three that ResourceTimeline has.
- 0a18ea0: Events in `@culmen/core/engines/time` can repeat. `ScheduledEvent` takes `repeat`, `except`, `timeZone`, `series` and `occurrence`, and `occurrencesIn` gives the occurrences that show in a range, on the clock of the event across time zones and daylight saving. `moveEvent` and `changeEvents` take a change to one occurrence with a `scope` of `one`, `following` or `all`, and `repeatScopes` says which of these a change can mean. An `EventMoveRequest` can also set or stop the repeat.

  `EventMove` gains `occurrence`, `scope` and `added`, and its `event` is always the id of a stored event. `landedEvent` now takes the shown events, the move and the time zone.

- 909ad13: Add `@culmen/core/engines/sign-in`, which runs the steps of signing in with a password, a passkey, a one-time code or another account. It also has `getPasskey`, which asks the browser for a passkey with JSON in and out. The spec is `@culmen/core/specs/sign-in`.
- 886ba43: `Source` takes `score`, from 0 to 1, for how well a source matches, and `sourceMatch` writes it as a percentage.
- 881b3c6: Add `headingItems`, which reads the items for TableOfContents from the headings on a page, `watchHeadings`, which says which heading the person has reached, and the TableOfContents spec as `@culmen/core/specs/table-of-contents`.
- f2750c8: The TextField spec describes `groups`. `@culmen/core/text-groups` groups a text and watches an input that shows one.
- 77774e3: Add `formatDate`, `formatNumber` and `formatList`, and the Time spec as `@culmen/core/specs/time`.
- dc29ed0: The specs of TerminalOutput and SegmentedBar say how to show a stack trace and the result of a test run.
- 09346eb: Add `@culmen/core/engines/tree-move`, which moves the items of a Tree and says what happened, and the messages of Tree.
- 132e938: Add the TreeSelect spec as `@culmen/core/specs/tree-select`, and `createTreeChoices` in `@culmen/core/controls`, which names what is chosen in a tree.
- c753d92: Add `treemapLayout` and `treemapSpot` as `@culmen/core/treemap`, and the Treemap spec as `@culmen/core/specs/treemap`.
- 4591435: Add the UndoDeadline spec as `@culmen/core/specs/undo-deadline`, and `undoTime`, `undoText`, `undoRefresh`, `canUndo` and `speakUndo`, which work out what it shows and says. Agents that operate a page do not see UndoDeadline.
- ed08223: UndoDeadline can cover a request that did several things. `undoSum` works out from its `items` how many can still be undone, until when and with what result.
- a6d73fe: Diagrams in Markdown and MCP apps in a frame follow a change of contrast.
- a7a1d7e: Add the Whiteboard spec as `@culmen/core/specs/whiteboard`, and `@culmen/core/engines/whiteboard-primitive`: how a whiteboard pans, zooms, selects, moves, resizes and edits.
- 94a097b: The import engine reads .xlsx files. `readFileTable` takes a CSV, TSV or .xlsx file and loads the code for spreadsheets only when it needs it. An import session names the visible sheets as `sheets`, reads another one with `setSheet`, keeps long numbers that a person agrees with through `keepNumbers`, and says how many hidden rows, columns and sheets there are. `openZip` checks the checksum, the place and the packing of each entry, refuses encrypted and zip64 files, and takes `maxUnpacked` and `maxEntries` for files that people upload. Without them it now refuses a file with more than 10,000 entries or 1 GB of unpacked data. `readXmlText` and `readStoredText` turn escaped text back.
- ed492f3: DataGrid takes `columnResize` and `columnMove`. People drag the edge of a header to change the width of its column, drag the header to move it, or do both from the new Column options menu with the keyboard or by touch. `columnOrder` and `columnWidths` hold the result, each with a default and a callback, so an app can save them. Set `minWidth`, `resizable` or `movable` on a column to limit it.

  `arrangeColumns` of `@culmen/core/engines/grid` now needs a `key` on each column.

- ae4681e: DataGrid takes `exportFormats` and `toolbar`. With `exportFormats`, an Export button writes every row that passes the filters to a CSV or Excel file, also the rows that are not loaded yet, or only the rows of the selected range. `exportValue` on a column says what goes into the file, `exportName` names it, `exportLimit` sets the most rows, and `onExport` lets the app make the file itself. `toolbar` puts controls such as a FilterBar above the headers. `grid.exportTable` gives the same rows to `writeExport` without the component.
- 5ff3e2d: DataTable takes `columnResize` and `columnMove`. People drag the edge of a header to resize its column and the header itself to move it, or use the options button in the header, which also works by keyboard and touch. Keep the result with `columnOrder` and `columnWidths`, set a first `width` and a `minWidth` on a column, and set `resizable` or `movable` to false on one that must stay.
- 9a01e7a: DataTable takes `exportFormats`. A button in the toolbar writes the rows to a CSV or Excel file, all of them or only the selected ones, as they are filtered, sorted, grouped and nested, with the columns that are shown. A manual table takes `exportRows` to read the rows of every page, `onExport` lets an app make the file itself, and a column takes `type` so that a day is exported without a time.
- 42fd39d: DataTable fits a phone. Set `essential` on the columns that must stay, and when the table is narrower than `--culmen-data-table-breakpoint`, 40rem unless you set it, the other columns fold into a list of names and values under each row. A Sort by field sorts by the folded columns, and their totals get a row of their own.
- bb13b04: Add a set of error pages to `blocks`.
- 6d627f6: `gridViewText` says a grid's filters, sorting and groups in words. Give it to an operator as the `text` of the view's state, and ChangeReview shows an agent's change of the view in those words.
- fffc7c0: Heatmap colors values on both sides of 0 on a two-sided scale: 0 is neutral, two colors mark below and above, and both sides use the same size of step.
- 996f3f3: MessageFeed takes `loadFailed`. It says that earlier messages did not load and offers to try again, and scrolling asks for nothing until then.
- a120493: Meter takes `shape="arc"`, which draws a gauge with the value inside it. `--culmen-meter-size` and `--culmen-meter-thickness` set its size.
- 738994f: In development, the console names the import when a component is on the page without its stylesheet or the design tokens, and says when it is outside an element with the class `culmen`. A production build holds none of this.
- d6b71fc: Add a monitoring dashboard to `blocks`.
- 07380e1: DataTable takes `getSubRows`, which puts rows under a row, to any depth. They open from the first cell, sort inside their parent, are selected with it, and a filter keeps the rows above a match. Set `--culmen-data-table-indent` to change how far each level moves in.
- ce24585: PageHeader takes `start`, a control before the title, and `children`, a row for what must stay in reach, such as a search field and a view switch. Around an ActionGroup, its actions stay beside the title on a phone.
- acd8b7b: Progress takes `shape="ring"`, which draws a ring with the value inside it. `--culmen-progress-size` and `--culmen-progress-thickness` set its size.
- 4b173d9: PromptEditor offers a choice of effort beside the model picker when the app gives it `efforts`, and passes the pick with each prompt as `effort`.
- 2085567: PromptEditor offers prompt templates in its `/` list when the app gives it `templates`. Picking one selects its first `{{blank}}` and a status counts the blanks left. `promptBlanks` lists the blanks of a prompt.
- d812c29: The MCP search finds a component by the other names people use for it, such as modal for Dialog.
- e176b23: `SidebarSections` moves a group with Alt and an arrow key on its handle, and says when the group cannot go further or the app refuses the move. A move builds on the one before it, also when the app stores that one late. `@culmen/core/engines/reorder-primitive` replaces `@culmen/core/engines/sidebar-primitive`.
- e6cbf09: Every spec says in `since` which version its component arrived in. The docs, `search_components` and the outline of `get_component` show it, so an agent does not offer an app a component that its version lacks.
- bcdade6: Add `other`, `notInside` and `since` to component specs, and `propText`, which gives the sentence for a prop.
- 32bdb52: An agent can work on a Whiteboard. `offerWhiteboard` makes the actions that read, add, change and remove objects, for `operator.offer`, and a person keeps or undoes each change in ChangeReview. `agentsOnBoard` returns the agents whose changes wait, for the `people` of Whiteboard. The new block "Whiteboard with an agent" shows both.
- 0d00ec2: Whiteboard has connectors: lines with corners, curved or straight, that join two objects and follow them. People draw them, join them to another object and write on them by pointer or by key.
- 67ab926: Whiteboard copies, cuts, pastes and duplicates objects, also from one board to another, and turns pasted text into a note.
- f08a4d8: Add `@culmen/core/engines/whiteboard`: what a whiteboard holds, edits to it as changes that people can send to each other, and an undo that keeps what others did since.
- 67ab926: Whiteboard groups objects, so that people select, move, change and copy them together.
- 631daa5: Whiteboard holds images. Given `uploadImage`, people choose, paste or drop them, and `resolveImage` says which addresses may load.
- 85cfdd8: Whiteboard takes `kinds`: an app's own objects, such as a task card, each with a tool, a drawing and something that opens it.
- ee62929: `whiteboardOutline` lists the objects of a Whiteboard for a Tree, with frames as branches.
- 77887cb: Whiteboard has a pen: people draw by hand in the colors of the board and three thicknesses, and move, resize, copy and undo a drawing like any other object.
- 1ad4f80: Whiteboard shows other people. `people` says where each one points and what they have selected, and `onPointerChange` tells the app where this person points.
- a8b6be9: Whiteboard stays quick with thousands of objects in view: when more than 400 are, it paints them as one picture, and pressing, dragging and the keyboard work the same on it.
- 57f60e6: Whiteboard keeps both edits when two people change different places of one text at the same time.

### Patch Changes

- 5ce21a7: A date in a RequestForm or an A2UI surface is a DatePicker, and a time alone in an A2UI surface is a TimeField. Each loads when it first shows.
- 5d2727e: Form fields keep the `id` and `aria-describedby` that the app gives them, beside their own label, help text and error. `Field` takes the two in its new `control` prop.
- ec4a23f: The Allow of a high-risk ApprovalRequest is an outlined danger button until the first press, and filled while it asks for the second.
- 5639716: The blocks list SegmentedControl where a person switches the view, and the FilterBar spec sends that job to it.
- 6c6e743: In a screen reader, the arrow keys of Chart work. The screen reader kept them for itself before.
- 2a6f5dc: Charts work out their own scales and ticks instead of loading d3-scale, so an app with a chart is about 9 kB smaller. Every chart looks the same.
- aeaa1bd: Copy, cut and paste work in DataGrid and PivotTable in Firefox when a person reached the cell with the keyboard.
- 40d5988: The Sidebar spec says when the drawer and the tooltips load.
- 72c8693: Expanding repeating events in a time zone is about four times faster.
- 544f608: The current link of a LinkList is tinted blue like every other selected row, and `--culmen-link-list-current-fg` sets the color of its text.
- f444af8: DataGrid shows a gray bar in each cell of a row that is still loading.
- d99bade: DatePicker and DateRangePicker open their calendar as a sheet from the bottom edge on a phone, with days large enough for a finger.
- 49bfde9: Resetting a form takes the unread text and its message out of DatePicker and DateRangePicker, and goes back to the first date, also when the field has no name.
- e099d59: Calendar, DatePicker and DateRangePicker follow the locale of LocaleProvider. A `locale` prop still wins.
- b6e412c: The docs of Pagination list what it takes, the docs of AlertDialog say how its buttons work, and a page whose component has no look props says where its other props are.
- 7c55b61: Dialog, AlertDialog and Drawer show the field that the focus wraps around to. A bottom Drawer opens at the start of its long text, and one with a handle draws a single focus ring.
- 726e2af: The checklists in a DocumentEditor have the look of Checkbox.
- fba1b70: Send in PromptInput is gray while there is nothing to send, as it is in PromptEditor. It carries `aria-disabled="true"` then, so copy the new markup if you use the CSS alone.
- 04b4285: A link in ErrorSummary finds a FileUpload, and a TagsInput with or without tags, by its `name`.
- 0a49999: A voice recording that ends right after it starts gives its result within half a second in Firefox.
- 75e5405: VirtualList keeps the row a person reads in view when a filter leaves out other rows, and the next row when it leaves out that one.
- 018f3d8: Gantt and ResourceTimeline in Solid keep the keyboard focus in Safari's engine when a redraw moves the row or event that holds it.
- 56608ba: VirtualList forgets the measured heights of rows that left the list, so a live log no longer slows down or takes more memory as old rows go.
- 262b419: Two calls of `connectRows` on one worker no longer take each other's answers.
- 60a5e24: Replacing a whole long list in a live region no longer compares every old item with every new one.
- 591bf14: When an app refuses a choice in NativeSelect, PromptInput or the page size of DataTable, Safari's engine reports the same choice again the next time.
- 4c482b2: A required Checkbox, Switch, RadioGroup, SegmentedControl, Rating or NativeSelect no longer reads as invalid to a screen reader before a person has answered. The controls now carry `aria-invalid="false"` until `invalid` is set, so copy the new markup if you use the CSS alone.
- 0e8cef0: A voice recording that ends right after it starts no longer waits forever in Firefox.
- 75e137c: Toggles in a row have the border of the other controls, and a pressed one has a blue edge. The ToggleGroup spec sends a switch between views to SegmentedControl.
- d8015cf: ToolCall and ToolCallGroup show a call that waits for a person in the warning color and as "Waiting for you", as AgentStatus does.
- 116d4e7: A browser agent that calls a tool which the app has since replaced gets an error, and the new tool does not run in its place.
- @culmen/icons@0.7.0

## 0.6.0

### Minor Changes

- d1a7725: ApprovalRequest and PlanReview say when an answer did not reach the agent, with `status="failed"` and `decision`, and `onRetry` sends the same answer again.
- d1a7725: ApprovalRequest takes the agent's own answers as `options`, and tells `onApprove`, `onDeny` and `onRevise` which one was pressed.
- 5f09e03: `ApprovalRequest` takes `targetStatus`, so a request about something that changed or is gone cannot be allowed and says why, and one that cannot be checked needs a second press. `outsideContent` lists what the agent read from outside the app on a high-risk request.
- 4131b3c: Scheduler and ResourceTimeline use the browser's time zone unless `timeZone` is set. On the server it is UTC until the page is ready.
- 0cd9aca: Card takes `headingLevel` for its `title`.
- 2f6e8cd: Checkbox takes an `error`, shown under its label and read out after it.
- 739dfa4: The ranking and grouping of CommandPalette's commands moved to `@culmen/core`, so every framework ranks them the same way.
- b175ea8: CommandPalette takes a `model` that turns words into the actions an app offers with `operator.offer`. The answer is checked, the last row says what will happen, and nothing runs until the person chooses it. Each tool from `operator.agent().tools()` that an app offers now has `offered`, with its summary and a check for its inputs.
- 3b3861b: Add `Comments`, a panel of comment threads for people and agents. A thread stands beside the thing it is about, takes replies, mentions and reactions, and can be resolved and reopened. `createElementPlaces` tells the panel where things are on a page, and an app can give places of its own, such as for a canvas or an editor.
- f2bcc0f: `a2uiSource` from `@culmen/core/adapters/a2ui-source` turns an A2UI surface into the source of a Solid or React component: its imports, stylesheets, typed data, checks and a callback for each press. It returns text and writes no file.
- 77d30b3: An Agent Client Protocol agent can ask for several values at once. `createAcpClient` puts such an elicitation in the run as a request of the kind `form`, and sends the values back, or `decline` when the person skips it. One field that is not a choice or plain text, such as a number or a date, becomes a form too. The `elicit` option now gets only the elicitations that no question or form can show, or that belong to no session.
- e26f13a: Add the playback logic of AudioClip, so that each framework shares it.
- 1c999da: Add the ButtonLink spec as `@culmen/core/specs/button-link`.
- 033e390: Add the specs of VoiceSession and Captions, and `captionLines`, which picks the newest messages with text.
- c6c6d19: Add the parts that Annotations, PlanReview and ChangeReview share between frameworks: `createAnnotationDrafts` holds the comments a person is writing, `createAnnotationFocus` moves focus on when a comment goes, and `watchPassages` with its helpers follows the selection in a text. `showPlan`, `planAnswer` and `createChangeFocus` do the same for a plan and for staged changes.
- f55e122: Add the parts that Comments shares between frameworks: `createReplyDrafts` holds the replies a person is writing, and `createCommentCards` puts each thread beside the thing it is about, follows it when it moves, and keeps the focus and the caret.
- 68185ca: Add `@culmen/core/engines/document`, a rich text editor for Markdown that rewrites only the lines a person edits and shows an agent's changes in the text. It builds on ProseMirror, which loads only with this engine. Add the DocumentEditor spec as `@culmen/core/specs/document-editor`.
- 4233e8c: Add the behavior around the text of DocumentEditor as `@culmen/core/engines/document-session`, so every framework package shares it. An editor made with `@culmen/core/engines/document` can show itself again with `restore` after `destroy`, with its text, selection and undo steps.
- 63c638b: Add the keyboard, swipe, preload and zoom logic of MediaViewer, so that each framework shares it.
- 629b7a6: Add the MessageParts spec as `@culmen/core/specs/message-parts`, and `shownParts` and `sourcesIn`, which pick what to draw from the parts of a message. `readableJson` indents JSON without changing its numbers or keys. `allowedMediaUrl`, which `a2uiMediaUrl` now points to, and `holdsMedia` say whether a picture, a sound or a video may load.
- 173cc15: People can refer to cells and rows of DataGrid with Alt+Enter, a button or a menu, through `surface` and `onRefer`. `createReferences().reveal` shows a reference in the grid after a sort, a filter or a page change, and moves the focus only for a person's press. A surface now gives the version of a target, and a reference that cannot be checked on this screen is `unknown` and not `missing`. A row source can give the position of a row with `locate`. A spec lists what people can refer to in `references`, and the docs show it.
- 1bacbfa: Add the behavior of PromptEditor as `@culmen/core/engines/prompt`, so every framework package shares it.
- 2fcede5: Add the Prose spec as `@culmen/core/specs/prose`.
- e6c6218: An agent can ask for several values at once. A run log takes a request and an answer of the kind `form`, and refuses an answer that does not fit the fields. The AG-UI adapter makes one from an interrupt whose `responseSchema` asks for several fields, or for one that is not a plain choice or text, and sends the values back under their names. Before, such an interrupt became an approval that nobody could answer. `@culmen/core/specs/request-form` describes the component, and `formFrom` reads fields from a JSON Schema. It leaves out a field whose limits the form cannot check. Code that handles every kind of request, or every `RequestRow` kind, now needs a case for `form`.
- fa3099e: Add how LiveView keeps a tree of the screen, its fields and its focus as `@culmen/core/engines/screen-tree`, so every framework package shares it.
- 2b51c96: Add the ToolCallGroup spec as `@culmen/core/specs/tool-call-group`, and `summarizeToolCalls`, which works out what its line says.
- 16d7989: Add `toolCallSeconds` to `@culmen/core/engines/runs`. It works out from a run log how long some tool calls ran, without the time they waited for a person.
- d058a31: Add the life of a spoken conversation, from the press that starts it to the removal that ends it, as `@culmen/core/engines/voice-conversation`, so every framework package shares it.
- 0af0afe: Add live voice conversations as `@culmen/core/engines/voice-session`. `createVoiceSession` plays the agent, writes what both sides say into a run log, and keeps only the words that were heard when the agent is cut off. `createWebRtcVoice` from `@culmen/core/adapters/webrtc-voice` connects it over WebRTC, and `VoiceTransport` is the port for any other service.
- 1feb1e2: `createPatch` makes the patch that DiffView shows from an old and a new text.
- f6e67c1: Edges, lines and marks in the accent color use `--culmen-color-accent-border`, so a theme with a pale accent keeps them visible. It follows `--culmen-color-accent-bg` on the `.culmen` root, and a section below the root that overrides the accent sets both. An app that overrides `--culmen-checkbox-checked-bg`, `--culmen-radio-checked-bg`, `--culmen-switch-on-bg`, `--culmen-calendar-selected-bg` or `--culmen-approval-request-approve-bg` sets the matching `-border` property too.
- 03e0ca5: GenerativeMarkdown leaves out a tag that was cut off because a person stopped the response.
- 4b863e4: DataGrid opens rows. `href` on a column turns its cells into links: Enter opens one, F2 still edits the cell, and the links add no tab stops.
- d58236f: Add the "Document with an agent" block: a document beside a conversation, with actions an agent can use to read it and suggest changes.
- 1528b8f: DocumentEditor marks the passages that people and agents comment on, and keeps each comment with its words while the text changes. A screen reader says which words are commented. Use it with `comments`, `onComment` and `onCommentsChange`, and with Comments beside it.
- 85be05b: DocumentEditor adds images from an address, and from files that a person chooses, pastes or drops when it gets `uploadImage`. It loads an image only from the address that `resolveImage` gives.
- 722311d: Typing / at the start of a line in DocumentEditor opens a menu that adds a heading, a list, a table and more.
- e63fb03: DocumentEditor reads the lists in text pasted from Word.
- 2a704a1: A drop in Scheduler or ResourceTimeline tells a screen reader the times that the app gave the event.
- 30eda8b: The Enter that opens a dialog, drawer or popover from a field no longer presses the button that gets focus in it.
- d564e41: With `editable`, a person can change the `action` of an ApprovalRequest before allowing it. `onApprove` now gets the action as it stands, so run that text.
- 97939e5: `RowSource.commit` gets who made each edit, a person or an agent with its id, in `by` on the edit. `write` of `createStagedChanges` gets it too. `createMemoryRows` returns its rows at once, so `query` and `get` need no `await` and no signal.
- a71c793: Empty takes `headingLevel` for its `title`.
- e21c8c9: Errors that appear in FileUpload, InlineEdit, PromptInput, PromptEditor, Annotations, AudioClip, ImageCropper and MemoryPanel wait for their turn in the queue of the page, so they no longer talk over an approval. FileUpload also says which file it was. An error that is gone before its turn is not read. The new `announceContents` in core does this for any element.

  These errors now have the role `status` instead of `alert`. A test that finds one by its role needs that change.

- e404325: Invisible characters, characters that change the direction of text and unusual spaces show as codes, such as `U+202E`, in CodeBlock, DiffView, the code of Markdown, and the names in ToolCall and ApprovalRequest. Copying a CodeBlock gives the original text. ApprovalRequest takes the exact `action`, with an `actionLanguage` for its colors, says when it holds such characters, and then does not offer to allow it always. `splitHidden`, `hasHidden` and `writeHidden` in `@culmen/core` do the same for an app's own text.
- 713ab00: `href` on a DataGrid column can return an `href` with an `onClick`, such as `linkTo` of `createUrlState` gives. Then a click or Enter on the cell changes the page without a reload.
- 0e60ec4: A DataGrid with suggested changes has a Show next button beside Keep all and Undo all. It goes to the next suggested change in the order of the rows, also when that cell is scrolled out of view or in a closed group.
- 9115533: An event with `keepsLength` can move in Scheduler and ResourceTimeline but not change its length.
- ab9e897: Markdown takes `code`, which draws each code fence, for example as a CodeBlock with a Copy button: `code={(block) => <CodeBlock {...block} />}`. The block keeps its element and its focus while the code streams. MessageParts in `@culmen/solid` shows code this way without being asked.
- 0793329: Markdown takes `diagram`, which draws `mermaid` fences in token colors. Pass `() => import("mermaid")`, version 13, which loads when a text first holds a diagram. MessageParts and GenerativeMarkdown pass it on.
- 0793329: Markdown takes `math`, which draws formulas as MathML. Pass `() => import("temml")`, which loads when a text first holds a formula. MessageParts and GenerativeMarkdown pass it on.
- 7e2c905: Markdown and GenerativeMarkdown take `size="lg"`, a reading size for documents. Markdown now takes its look from Prose. A Culmen component inside Markdown keeps its own look.

  **Breaking:** `--culmen-prose-code-bg`, `--culmen-prose-rule` and `--culmen-prose-link` replace the same three variables of Markdown. In HTML you wrote by hand, a `culmen-markdown` element needs the `culmen-prose` class too.

- 9ded0ca: MessageParts folds two or more tool calls in a row into the line of a ToolCallGroup. Give `toolCallSeconds` to say how long the calls of a line took. Calls that your own `toolCall` draws fold too, and stay in view while they wait for a person. `groupToolCalls` in the core puts the calls together.
- e461270: ApprovalRequest takes `onNeverAllow` beside `onAlwaysAllow`, and `rule`, which says in words what a lasting choice covers.
- bb1d988: `outsideContent` lists what an agent read from outside the app since the person's last prompt. The app says where each tool's result comes from, and a tool it has not described counts as outside.
- 58a3217: Scheduler, ResourceTimeline and Gantt report a press on an event or a task, which the app can cancel to show it in its own way. Their `children` get a `close` function.
- 809939a: CommandPalette takes `finalFocus`, so focus can go to the page that an action opened.
- 91d41b5: A step of a Plan can be `waiting` for the person or `canceled`.
- 6f1726c: PromptEditor passes `onSubmit`, `onQueue` and `onSteer` a third argument with the `attachments`, the active `tools` and the chosen `model`, so a message that waits keeps them. It passes only tools and a model that it still offers, and shows the first model when the chosen one is gone.
- f329773: PromptEditor takes `dictate`, which shows the words in the field while a person speaks.
- e7318ab: `promptFromText` reads the text of a sent prompt back into a value, with its mentions and commands as tokens, so an app can let a person edit the message in PromptEditor.
- f3e1818: Add `quoteFinder`, which finds a quote in a text by the words before and after it.
- 881d0e5: `returnTile` undoes one change to a DashboardGrid and keeps the changes made since.
- 30f9a83: The run log gets three helpers: `isStep` chooses the changes that a replay steps over, `requestFromRowId` gives the run and the request of an inbox row, and a run port can send a `comment`.
- cb48b7b: AgentPresence, ChangeReview, Handoff, PlanReview, McpAppFrame, MessageVersions, MessageActions, VoiceInput, CodeBlock, DiffView and the queued prompts speak through the shared announcer. The answer to a person's own press, such as "Copied", is read at every level.
- 72ebaa9: On a narrow screen, pressing `Sidebar.MenuButton` closes the drawer, as a link does. A button with `aria-expanded` or `aria-haspopup` keeps it open, and so does preventing the default. `setOpenNarrow(false, () => element)` of `useSidebar` says where the focus goes.
- 21a3c19: A DataTable column takes `nowrap`, which keeps its text on one line, so an id or a date does not break on a phone.
- c9dbf5a: DataTable, DataGrid, PivotTable, Chart, QueryBuilder, FilterBar, TagsInput, TextArea, EmojiPicker and the period of the schedules speak through the shared announcer. After a key press a newer text about the same thing is read at once, because the key already cut the older one short.
- e257529: Set `--culmen-toast-inset` on the toast region to keep toasts clear of something at the bottom of the screen, such as a prompt box on a phone.
- ce7a944: What Toast, Select, the boards, the schedules and other parts built on UI SDK say goes through the shared announcer, so a notice no longer talks over an approval. A newer urgent text about the same thing interrupts the older one.
- 3cef4ea: ToolCall has the status `canceled`. When a person stops a run, the Agent Client Protocol, AG-UI and chat adapters give it to every call that had not finished, so none of them seems to run on. The status stays after the next prompt, until the source sends a real result. `fromPiState` gives it to a call that Pi aborted. A stored AG-UI or TanStack call without a result shows as failed once the person has gone on, as it does with the AI SDK. Code that handles every `ToolCallStatus` now needs a case for it.
- b11d972: A ToolCall that is done shows a check without the word Done, which a screen reader still reads. The other statuses keep their words, and so does a `statusLabel` of your own. In your own markup, add `data-quiet` to hide the word.
- 5ba36c1: `createUrlState` returns a third function, `linkTo`. Spread `linkTo(value)` on a link, and a press changes the page without a reload, while a new tab, a copied address and the keyboard keep working.
- fd52939: VoiceInput takes `onListen`, which gets the sound in pieces while the person speaks.
- 4c403e0: `planTasks` can make a task `wait` for another. It moves what has to move and refuses a circle.

### Patch Changes

- f459942: A part of an A2UI screen that the agent marks as live is read in turn, after any approval, and only when its text changes.
- 50beba2: `dropCard` in `@culmen/core/engines/board` works out the cards after a drop on a board, also when an earlier move is still on its way.
- 36e70c5: `--culmen-conversation-max` also works on an element around the Conversation, so a prompt box can share the width of the messages.
- 2fdc498: A call that stops while its save hangs no longer holds up later changes and undo. When that save lands within a minute, the change is still listed and can be undone.
- 8360184: `tileSteps` in `@culmen/core/engines/dashboard` lists the moves and sizes that the menu of a dashboard tile offers.
- 08493e0: DatePicker and DateRangePicker say in the field that a typed date cannot be read or chosen.
- f1c64fd: The docs say how to focus a field from code, how a DataTable column takes its value, how to open a Dialog without a trigger, and that an Item title stays on one line.
- 58e7705: The docs say how NumberField treats a number outside its limits, and how to let a wide Table scroll on a phone.
- fa5fc9e: The docs say when SplitView shows one pane, why a Chart always offers its data as a table, and how to let a person say why they send a request back.
- 320c10e: DocumentEditor says the change that a person moves to through the queue of the page.
- baaef15: Closing the menu of a line that was dropped on a FlowCanvas returns the focus to the node the line came from. `@culmen/core/engines/canvas` holds what the menu offers.
- 1b96103: A line of a FlowCanvas keeps to its node when the node changes size while a person moves it.
- 3f3cc75: The docs of ErrorSummary, ApprovalRequest and Suggestions say where an app moves the focus, and those of Sources how a router opens a source.
- bf24492: `createTaskMoves`, `createGanttText` and `createGanttKeys` in `@culmen/core/engines/time` work out the moves, the words and the keyboard of a Gantt chart for any framework.
- 63a8af1: The GenerativeMarkdown docs say how an app that holds `data` keeps two values that change in one press.
- d248753: A DataTable with thousands of selected rows compares its selection in one pass, so the page stays quick.
- 26ec4c6: Markdown no longer adds a backtick to a code block in a list while it streams.
- 86a1db2: A long conversation shows sooner, because messages share the formatter of their times.
- aa0142a: The `Body` of Drawer, Dialog and AlertDialog keeps a `tabindex` that the app sets, and a field that takes the focus stays clear of the edge of the scrolling content.
- 85ea7f5: A page written from an agent's surface passes what changes in its live parts to the shared announcer, as the surface itself does, so a screen reader does not read it over an approval. The page calls `queueA2uiLive` from `@culmen/core/adapters/a2ui-page`.
- a6fa48a: PivotTable returns the focus to a field when a press closes its menu before the menu has faded in.
- 1de355d: `pivotFieldMenu` and `pivotAddMenu` in `@culmen/core/engines/pivot` list what the menus of a pivot table offer, with the layout that each choice gives.
- dc46347: Scheduler, ResourceTimeline and Gantt write dates with the same spaces on the server and in the browser. The plans, moves and forms behind Scheduler and ResourceTimeline are in `@culmen/core`, for any framework.
- c71199f: The steps of a query builder that need no framework are in `@culmen/core/filter`, so each framework uses the same ones.
- 4d59563: The docs of SplitView say where to move the focus when a narrow one hides a pane.
- cdb7f1a: DataTable stays on its page when new data still has most of the rows on it, so a live list no longer sends a person back to the first page. This needs `getRowId`.
- c5fd8fe: `@culmen/core/engines/walkthrough` works out where the camera of a FlowWalkthrough looks, for any framework.
- fc1ca22: When CommandPalette turns words into an action, invisible characters in its values show as codes too, not only those that change the direction of text.
- @culmen/icons@0.6.0

## 0.5.0

### Minor Changes

- 52043bd: Alert has a solid status icon, a dark title, a soft outline and no side stripe. It takes `actions` for buttons and `onClose` for a close button, with `Alert.Actions` and `Alert.Close` for other layouts.

  **Breaking:** `--culmen-alert-icon` replaces `--culmen-alert-title`. In HTML you wrote by hand, put `data-own-icon` on an alert whose icon is not a status icon.

- eb5325f: ApprovalRequest has a soft outline and no side stripe. A high-risk request sits on a light danger background and leads with a solid warning icon in place of the diamond. `--culmen-approval-request-icon` sets the color of the icon and the outline.

  **Breaking:** the markup now starts with an icon, so add that to HTML you wrote by hand.

- 17d8d7f: Attachments opens a file that is ready when the app gives `onOpen`, for example in a MediaViewer.
- 67e6a6d: Add `switcher` to `Breadcrumb.Item`, for a compact ScopeSwitcher beside the name of a level.
- 00beab1: Chart draws lines over bars when a series sets its own `kind`, a second axis with `axis: "end"`, and labelled lines for `targets`. `onPointPress` gives the row and series of a pressed point, by pointer, by keyboard and from the data table.
- 44df336: The Agent chat block shows how a person edits a prompt they sent and steps through its versions.
- 0dcd5f3: Conversation keeps its messages in a centered column of at most 48rem, so lines stay readable on a wide screen, and the log still scrolls from anywhere in it. Set `--culmen-conversation-max` to change the width, or to 100% to use all of it. MessageFeed keeps the full width unless the variable is set.
- a8bb541: Resume an Agent Client Protocol session after a lost connection. `createAcpClient` takes a `connection` signal, and its client has `resume`. A run stays as it was until you resume or load it, a request that the agent asks again keeps its answer, and `load` adds the messages that the log missed. A new `request.delivered` event sets `closed.delivered` on a request once its answer went to the agent.
- 442cb9e: `operator.agent().tools()` returns one list of tools that run, for the app's own agent, an outside agent or the browser's. `operator.offer` adds what the app can do as a whole, with `defineAction`, and `offerGrid` does so for a DataGrid. A person can undo each change, and a consequential action waits for one. `connectWebMcp` from `@culmen/core/adapters/webmcp` gives the list to a browser that supports WebMCP.

  **Breaking:** `tools` on an operator's agent was a property and is now a function, so write `tools()`.

- 227af9a: Add the Activity and saved items block.
- f60be8b: Add `fromAiSdkMessages` in `@culmen/core/adapters/ai-sdk`, which turns the messages of Vercel's AI SDK into `ChatMessage`s, with their files, sources, tool calls and approvals.
- aec09b2: `announce` reads text to screen readers through one queue for the whole page. Each message has a priority of `now`, `next` or `whenever`, a topic whose newer message replaces the one that waits, and the level of detail that it needs. `sharedAnnouncer` sets that level, repeats the last message, waits while an app holds it for other sound, and keeps a short history.
- c1900eb: Add the AudioClip spec as `@culmen/core/specs/audio-clip`.
- c1d4641: Add `createChatRun` in `@culmen/core/adapters/chat-runs`, which writes a chat from any AI kit to the run log, asks for its approvals and sends the answers back.
- 4da8e62: Add `card` to the RadioGroup, Checkbox and CheckboxGroup specs, and a description for each option. Agents see an option by its label without the description.
- f06bb65: Add the text for a lost connection, and describe `connection` in the specs of Conversation, MessageFeed and RequestInbox.
- 7fce005: Say in the specs of Suggestions, MessageActions, PromptInput and PromptEditor which content they take.
- e11a0b5: Add `lastDays`, which gives the start and end of a period that ends today.
- c5b7243: Add `size`, `expanded`, the header and the footer to the Drawer spec, with their text in `drawerMessages`.
- ff9e515: Add the text of the Drawer handle as `drawerMessages`.
- 7bc2272: Add the EmojiPicker spec as `@culmen/core/specs/emoji-picker`.
- e9bcacd: Add `@culmen/core/emoji`, a list of 1,898 emoji with English names, search words and groups, made from `emojibase-data`. A search puts the emoji with exactly the typed name first, and finds a name typed without spaces, such as thumbsup. Its MIT license ships as `dist/LICENSE-emojibase-data`.
- c0478a0: Add the FileViewer spec, and `fileKind`, which says how a file shows from its name and media type.
- 30babea: Add `@culmen/core/engines/walkthrough`, which arranges the steps of a flow into rows, stages and lines that pass no screen, and the FlowWalkthrough spec as `@culmen/core/specs/flow-walkthrough`.
- 5bb9b98: Add the Funnel spec as `@culmen/core/specs/funnel`, and its built-in text as `funnelMessages`.
- a4369fb: Add the Heatmap spec as `@culmen/core/specs/heatmap`, and `heatmapLayout` as `@culmen/core/heatmap`, which places each row of data in its cell and gives it one of five color steps.
- 57081cb: Add the ImageCropper spec as `@culmen/core/specs/image-cropper`.
- 194bcde: `initials` makes the initials that an Avatar shows from a name.
- 96d5c8b: Add the LinkPreview spec as `@culmen/core/specs/link-preview`.
- 4f1f1e6: `@culmen/core/markdown` reads a link to the `mention:` scheme as a `mention` node, with the text PromptEditor writes for a mention.

  **Breaking:** a `switch` over `MarkdownInline` types has one more case.

- ae02109: Add the MediaViewer spec as `@culmen/core/specs/media-viewer`, and the `MediaItem` type.
- 7dc56b9: Say in the specs of Message, MessageVersions, Conversation, MessageFeed, Attachments, Reactions and TypingIndicator which content they take. An agent can draw Message, Conversation, Attachments and TypingIndicator.
- 938b362: Say in the MessageFeed spec what a channel needs, and add `formatDay`.
- 609cf34: Messages keep their images, audio, video and documents. The AG-UI, TanStack AI and ACP adapters give each one as a `file` part, and a tool call lists what it returned in `files`. An address that could run code is left out.

  **Breaking:** code that reads `text` from every part that is not a tool call now needs to check for `file`.

- 2143dbd: Add messages from `person` to the Message spec, with a time, an edited mark and a number of replies.
- 5387634: Add the ModelPicker spec as `@culmen/core/specs/model-picker`, and the `Model` type with its provider and abilities.
- d62d922: The specs of Calendar, CommandPalette and Tour list the content they take in `data`.
- b45d360: Add the loading and error text of a server search to `commandPaletteMessages`.
- 30a5dee: Describe how Menu and Select open on small touch screens.
- 5d45072: Add `fromPiState` in `@culmen/core/adapters/pi`, which turns the state of a Pi agent into `ChatMessage`s, and `createPiApprovals`, which holds a tool until a person answers.
- f8ec4f6: Add the QrCode spec as `@culmen/core/specs/qr-code`, and `qrCode` as `@culmen/core/qr-code`, which turns text into the path of a QR code and leaves room for a logo that the code can be read without.
- 1cae1c6: Add the QueryBuilder spec as `@culmen/core/specs/query-builder`, and its built-in text as `queryBuilderMessages`.
- 0487481: A `Reference` names a part of the screen: a whole surface, items, cells, a passage or a span of time. It travels as an address in a prompt or a response, an approval and a comment can be about one, and `createReferences` finds and shows it.

  **Breaking:** `AnchorStatus` is now `ReferenceStatus`. A reference to a screen that is not open is `unknown`, and only a target that is gone is `missing`.

- fc9684a: Add the ResponseCompare spec as `@culmen/core/specs/response-compare`.
- 7180d96: Keep a run log in step with a store on your server. `connectRunLog` opens from a snapshot, reads on after a lost connection and sends what a person decides, through `createHttpRunStore` or a `RunStore` of your own.

  **Breaking:** `subscribe` now gives a list of events, and `decide` takes no id for an answer, because a request has only one.

- ea70df4: Add the Scene spec as `@culmen/core/specs/scene`: a flat, decorative drawing of one situation for an empty screen.
- bb00e58: Add the ScopeSwitcher spec as `@culmen/core/specs/scope-switcher`, with the `Scope` type.
- 0a552e4: Add the SignaturePad spec as `@culmen/core/specs/signature-pad`, and `signatureSvg`, which turns a drawn or typed signature into an SVG picture.
- 3464bcd: A message can hold a `source` part, and `url` of a `Source` is optional, for a document that has no address.

  **Breaking:** code that reads `url` from a part that is not text or a tool call now needs to check for `source`.

- a1ffe70: Add `description` and `invalid` to the steps of the Stepper spec.
- dda6663: Describe tabs that scroll and close.
- 2eefe29: Add the Team channel block.
- 9f3d9da: `timeToasts` gives each toast in a queue its time on the screen: five seconds, or no limit for an error or a toast with an action.
- c982969: Add the Tour spec as `@culmen/core/specs/tour`.
- 535d872: Add the text of upload progress, retry and saved files to `fileUploadMessages`.
- 6e3f3de: The docs describe a new block, Dashboard builder: figures, charts and tables that people add, arrange and save.
- d077afc: **Breaking:** Autocomplete, Combobox and CommandPalette call the content for no results `empty` instead of `emptyMessage`, as DataTable and the other lists do.
- aa57fb5: ErrorSummary leads with a solid error icon and has dark text, a soft outline and no side stripe.

  **Breaking:** `--culmen-error-summary-icon` replaces `--culmen-error-summary-title`. The markup now starts with an icon, so add that to HTML you wrote by hand.

- 61a4fca: A filter list can hold a `FilterGroup`, which matches all or any of its rules and can nest. Add `replaceRule`, `removeRule` and `ruleAt`.

  **Breaking:** `filters` is typed `readonly FilterRule[]` where it was `readonly GridFilter[]`, so code that reads filters back checks `isFilterGroup` first.

- 20704ca: **Breaking:** FlowCanvas calls its selected nodes `selection`, with `defaultSelection` and `onSelectionChange`, as DataTable does. The canvas engine uses the same names. They were `selected`, `defaultSelected` and `onSelectedChange`.
- 4b8edb7: The button that goes back to the newest output in Conversation, MessageFeed and TerminalOutput is now a round arrow with an accessible name and a tooltip. MessageFeed shows the number of new messages beside the arrow. `jumpLabel` sets the accessible name.
- f51dc35: LiveRegion speaks through the shared announcer, so two regions on a page no longer talk over each other. It also takes a `topic`, whose newer text replaces the one that waits, and a `level`.

  **Breaking:** an app can no longer read `aria-live` from its element once it runs, because it is `off` there.

- 384140d: LiveView takes a `tree` of what the screen shows and draws it as real controls over the picture, so a person can read the screen with a screen reader and use it by keyboard. Their input goes out through `onScreenInput`, and `focused` moves focus with the real screen.
- ff8426e: Markdown reads a link to the `cite:` scheme, such as `[1](cite:retry-guide)`, as a citation. Pass `citation` to Markdown or GenerativeMarkdown to draw it, for example as an InlineCitation that previews its source.
- 8b72548: Agents can use Markdown in an A2UI surface through Culmen's catalog.
- 7690d2d: Message says when it is `sending` or `failed`, with the reason in `error` and a button to try again when the app gives `onRetry`.
- a22187e: Conversation, ToolCall, ApprovalRequest, RequestInbox, AgentStatus and ActivityLog speak through one queue. An approval is read before anything else. A finished response is read once, by its first sentences and the number of words left, and not while it streams. A tool that finishes and a run that starts are read only at the level `full`.
- d77a6ed: Add `Drawer.Body`, `Dialog.Body` and `AlertDialog.Body`. Put the content in one, and only the content scrolls, between the title and the buttons.

  **Breaking:** Content outside a body scrolls the whole panel, with its title and buttons. Put it in a body to keep them in place.

- cf3a98f: PromptEditor takes emoji with `emoji`: a picker that inserts at the caret, and a list by name after a colon, such as `:rocket`. Pass a function to load the names in another language.
- f9b3e68: PromptEditor has a formatting bar, turned on with `formatting` and shown from the start with `formatting="open"`, that writes Markdown marks around the selection, with shortcuts for bold, italic and code. `formatPrompt` in `@culmen/core` makes the same edit without a page.
- 877ffbd: PromptEditor takes `improve`: a button asks for a better version of the prompt, shows it while it is written, replaces the prompt and offers Undo.
- 1f5a259: PromptEditor is one row until the prompt needs more. `layout="stacked"` keeps the field on its own row as before. The model choice is a ModelPicker, so `models` also takes a provider, a description and abilities. Send reads as disabled until there is something to send, files dragged over the field show where they land, and suggestions and queued messages sit above the box.

  **Breaking:** a `culmen-prompt-editor__box` element now holds the border, the background and the padding, so a class on the form that styled those moves to it. `.culmen-prompt-editor__model` replaces `.culmen-prompt-input__model` here.

- f914b59: With `formatting`, PromptEditor keeps the formatting of pasted text as Markdown. A long paste that became a file gets a button that puts it back in the field, and Attachments takes `showText` for it.
- e35d32f: A message in PromptEditor's queue can be edited, moved and sent now, with `onEditQueued`, `onQueueOrderChange` and `onSendQueued`. ArrowUp in an empty prompt takes back the last one. Give a queued prompt its `value` to keep its mentions when it is edited.
- 83cd627: PromptEditor takes `sendOptions`, other ways to send that open from a button beside Send, such as sending later.
- e35d32f: PromptEditor can send a message into the response that streams, with `onSteer`. With `onQueue` as well, `whileStreaming` says what Enter does, and Enter with Control or Command does the other.
- 1720792: PromptEditor takes `tools`: a plus button opens a menu with Attach files and the tools, and each tool that is on shows beside it. `activeTools`, `defaultActiveTools` and `onActiveToolsChange` hold which are on.
- 9863e83: PromptEditor takes `transcribe`: a person can speak, and the text goes in at the caret.
- 366b8f5: PromptInput and PromptEditor take the next message while a response streams: `onQueue` receives it, `queue` lists the messages that wait and `onRemoveQueued` takes one back.
- 932b49b: The spec of Question lists the content it takes, so the agent docs describe its prompt and options. `onAnswer` is optional.
- 43e298a: Reactions opens the whole EmojiPicker with `anyEmoji`. `onReact` then gets the name of the emoji as `label`.
- 33f30af: Sidebar suits a list of chats: groups collapse from their label, `SidebarSections` lets people reorder them, links can be `unread`, `Sidebar.ItemMenu` gives a row a menu that appears when needed, and `Sidebar.Selection` selects several rows.
- a24573f: A spec can list what a component says to a screen reader in `spoken`, and the docs show it in a Speech section.
- db3f0cb: Keep toasts at the bottom of the screen above the footer of an open Drawer.
- cc88227: Toast has a solid status icon and rounder corners in place of the colored side stripe.

  **Breaking:** `--culmen-toast-accent` is gone.

- 2549537: The docs describe a new block, Workflow builder: steps on a canvas with their settings beside them, a test run and publishing.

### Patch Changes

- ec645db: A2uiSurface loads tabs and dialogs when a surface needs them, which makes its first load smaller. Server HTML shows a placeholder in place of tabs. A part whose code does not load says so.
- 99270f9: A screen reader no longer runs the time of an ActivityLog entry into its detail.
- da90e22: List ScopeSwitcher in the Inbox, Agent workspace, Multi-model chat, Team channel and Project planner blocks.
- 1469a02: `@culmen/core/controls` now holds the code that moves focus from an error to its field and that finds the value under a press on a slider track, so every framework package shares it.
- f856ac9: The Agent Client Protocol and AG-UI adapters go on adding events after a store refuses one. Their event ids came from the position in the log, which moves back then, so an id could repeat and later events were left out.
- 25382f7: `fromTanStackMessages` shows the reasoning of a structured answer.
- f556182: DataTable counts every id of a controlled `selection`, also when the app filters the rows before it passes them, so the bar and the app agree on what an action changes. It says "2 selected, 1 not shown" instead of "hidden by filters".
- bf4b130: Screen readers read the help text of Gantt when focus enters the chart, not on every timeline cell.
- f494020: Markdown reads finished text again when more is added to it, so "Total: 1" that becomes "Total: 10" stays one paragraph.
- 8354170: Tighten the built-in sandbox page of McpAppFrame.

  **Breaking:** the page now has a `blob:` address, so a page whose content security policy sets `frame-src` must allow `blob:` there.

- cc2e955: NVDA no longer calls the choices of an unanswered Question invalid.
- 643f69e: MessageActions and the add button of Reactions also wait for hover on a laptop with a touch screen, where they were always shown. A tap on the message or keyboard focus shows them. Phones and tablets still always show them.
- 4ff7593: In NVDA, Space picks up an event in Scheduler and ResourceTimeline and the arrow keys move it, as their help text says. The help text is read when focus enters the events, not on each event.
- 56c36d2: A link in `ErrorSummary` to a NumberField by its `name` moves focus to the text, not to the Decrease button.
- 34e1ed1: Undoing several staged changes at once writes the newest first, so changes that build on each other all go back. The buttons that keep or undo a change in DataGrid and DiffView are hidden from agents.
- Updated dependencies [0b6f582]
  - @culmen/icons@0.5.0

## 0.4.0

### Minor Changes

- 4016ea9: `createA2uiCatalog` in `@culmen/core/adapters/a2ui-catalog` writes an A2UI 1.0 catalog from component specs, so an agent can be told which Culmen components it may use. `readA2uiMessage` in `@culmen/core/adapters/a2ui-messages` checks an A2UI 1.0 message and says what is wrong with it. A spec's `data` now tells text (`content`) from places that hold other components (`component` and `components`).
- a3a0a13: `A2uiSurface` can draw Culmen's own components. Pass `culmenCatalogs` from `@culmen/solid/a2ui-catalog`, alone or beside the basic catalog, and give the agent the definition from `createA2uiCatalog`. Each component loads when a surface first shows it, and one inside another gets the context of its parent, so a group can control its members. `createA2uiRenderer` does the same for a component of your own that has a spec.

  A spec's `data` can say that a value is a `url`, and whether the browser loads it.

- a596df7: `A2uiSurface` renders A2UI 1.0, with function calls in both directions, several catalogs on one surface, `@index`, `formatString` with functions, Markdown text, live regions and component weights. It no longer renders 0.9.

  To move over:

  - Pass what the agent sends to `receiveA2uiMessage`, which returns the new surfaces and a `reply` to send when there is one.
  - `onMessage` replaces `onAction` and gets every message for the agent. Set `agentFunctions` to let bindings and checks call the agent's functions and report their errors, which can both reveal what a person types before they submit it.
  - `catalogs`, a record from catalog id to components and functions, replaces `catalog`, `functions` and `actions`. A function is now an object with `run`.
  - `onDataChange` and `onMessage` pass `ChangeDetails`, and an edit can be refused.
  - In core, `resolveA2uiSurface` replaces `resolveA2uiNode`, and `runA2uiAction` replaces `createA2uiAction` and `runA2uiLocalAction`.
  - An action that an agent or the app presses no longer runs a function with `requiresUserActivation`, such as `openUrl`.

- cf19197: File edits that an agent makes over the Agent Client Protocol join the run as artifacts, one version for each edit, with the text before and after. ArtifactPanel can then show them. An edit whose request was denied or withdrawn is left out.
- 4977994: `@culmen/core/engines/bridge` lets agents operate the controls on a page. `createOperator` gives each agent its own `snapshot`, `query` and `act`, credits every change to the agent that made it, and records it so a person can keep or undo it, except in password and one-time code fields. Submitting or resetting a form or pressing a danger button waits for the person's approval. With Vite, add `optimizeDeps: { exclude: ["@ui-sdk/core"] }`, so the page loads one copy of it.
- 2ccf748: Attachments shows a picture for an attachment with a `preview`, which is an address or the image file itself. PromptInput gives the preview of the images a person adds.
- d7467aa: Avatar takes `presence`: online, away, busy or offline. Each has its own shape, and the accessible name says it.
- a81f072: The specs of Button and Toggle list the content they take, so an agent can draw them.
- 0139ab5: AgentStatus has a `canceled` status, shown as a stop sign and the word "Canceled". Every status a run can have in `@culmen/core/engines/runs` can now be passed to it as it is.
- be4ac30: Checkbox takes `indeterminate`, for a checkbox that turns a list on or off while only part of the list is on. Agents set the options one by one while it is mixed.
- d0dd438: CodeBlock can number its lines, mark some of them, show a file name and fold long code behind a button. Copy still copies the whole code, and selected text carries no line numbers.
- 057d503: Combobox can pick several choices with `multiple`, shown as removable chips. A choice's `group` lists it under a heading, `search` loads choices from a server as the user types, and `onCreate` offers to create the typed text when no choice matches it.
- 9b894bd: The spec categories `ai` and `agentic` are now `conversation` and `agents`. Conversation holds every part of a chat, between people, agents or both. Agents holds what follows, answers or steers an agent's work, or shows what it made. Markdown, CodeBlock, DiffView, FileChanges, TerminalOutput and ActivityLog are now under Data display, and Shimmer is under Feedback. Only code that reads `category` from a spec has to change.
- 9ef2030: Add the AgentPresence spec and its messages. An operator from `@culmen/core/engines/bridge` has `presence`, which tells which control each agent is using and which agents wait for the person.
- 9e7f1b1: Add the Annotations spec as `@culmen/core/specs/annotations`, and its logic: `settleDrafts` keeps the text of a comment until the comment is saved, and `placeByPassage` finds a place beside a selection that covers none of its handles.
- 876a188: Add the ArtifactPanel spec as `@culmen/core/specs/artifact-panel`, and its built-in text.
- 89dc3e1: Add `artifactRows` in `@culmen/core/engines/runs`, which gathers the versions of each artifact of a run. `versionToShow`, `versionBeside` and `artifactNews` say which version a person should see, what is beside it and what to announce. `createScrollPlaces` keeps a scroll place for each thing one scroll area shows.
- 7a18009: Add the Autocomplete spec as `@culmen/core/specs/autocomplete`, and its text as `autocompleteMessages`.
- dd63936: Add the AvatarGroup spec as `@culmen/core/specs/avatar-group`.
- de22692: Add `@culmen/core/engines/board`: the columns, cards and moves of a board, what an agent can do with it, and `moveCard`, which works out a move without changing the cards it is given.
- 4f6c99e: Add the Board spec as `@culmen/core/specs/board`, and `@culmen/core/engines/board-primitive`, the drag, focus and keyboard behavior that every framework package renders.
- 888d31f: Add `@culmen/core/engines/canvas`: the nodes, ports and links of a flow, and what an agent can do with it. `editFlow` makes one or more edits together or says why it cannot, `addEdits` finds a place and the links for a new node, `createFlowHistory` keeps the changes to undo and redo, and `undoFlowChange` takes a change back and keeps what changed since.
- d75a996: Add the ChangeReview spec, its messages, and `showChangeValue` and `changeNote` in `@culmen/core/engines/operate`, which put a staged change into words.
- 923c5f0: Add the CheckboxGroup spec as `@culmen/core/specs/checkbox-group`, for a group of checkboxes under one label.
- b5328d9: Add the ColorPicker spec as `@culmen/core/specs/color-picker`.
- 1a53f78: `@culmen/core/controls` holds the helpers that a framework package needs to report a change to a native control, say who made it and put the control back when the change is refused.
- f8837f8: Add the layout of a dashboard as `@culmen/core/engines/dashboard`, the DashboardGrid spec as `@culmen/core/specs/dashboard-grid`, its behavior as `@culmen/core/engines/dashboard-primitive`, and its messages.
- 4c815a9: Add the DataGrid spec as `@culmen/core/specs/data-grid`.
- 0198964: Add the FilePreview spec as `@culmen/core/specs/file-preview`.
- 750a376: Add the FlowCanvas spec as `@culmen/core/specs/flow-canvas`, its behavior as `@culmen/core/engines/canvas-primitive`, and its messages.
- 73078d2: Add the Gantt spec as `@culmen/core/specs/gantt`, and the time range, ticks, link lines and keys of a Gantt chart to `@culmen/core/engines/time`.
- 942b73e: Add `@culmen/core/adapters/generative-markdown`. `parseGenerativeMarkdown` turns Markdown with component tags into the components of an A2UI surface, and `generativeMarkdownGuide` tells an agent how to write it. The GenerativeMarkdown spec is `@culmen/core/specs/generative-markdown`.
- e35e0f9: Add `GridColumn`, `GridView` and `gridActions` to `@culmen/core/engines/grid`: how a grid column is described, what a saved view holds, and what an agent may do in a grid.
- ab4bd5b: Add unsaved cell edits to `@culmen/core/engines/grid`: a layer over the data that follows each edit through saving, a conflict or a rejection. A row has one version, and every cell saved in one commit gets the version the row ends on.
- b8897b4: `createGrid` takes `groupBy` and `collapsedGroups`, and puts the rows a source returns under a header for each group.
- acdaffe: A grid query can group rows by a column and leave out the rows of collapsed groups. A page then lists every group with its value and count, or `null` when a server does not count.
- d634330: Add `createGrid` to `@culmen/core/engines/grid`, the state of a data grid without a framework: the rows in view and their loading, sorting, the active cell and its keys, the open editor, and saving with conflicts and rejections. Its text is in `dataGridMessages`.
- c8da9c9: A grid made with `createGrid` can select a range of cells, copy it as text, paste or clear many cells as one change, and undo and redo a person's own changes.
- 040aced: A `RowSource` can have `get`, which returns the rows with some ids as they are now, so a grid can refresh a changed row without asking for its page again. `createMemoryRows` has it, and it goes on with the order it found while a query keeps the same `filters` and `sorts` arrays. A saved edit then moves no row until new arrays ask for a new sort.
- 42b7005: `createGrid` takes `staged`, a set of staged changes, and shows what an agent wants to change in a cell until the person keeps or undoes it. `writeToRows` makes the function that saves kept changes through a row source.
- d0d261b: Add `createRowLayout` to `@culmen/core/engines/grid`, which works out the rows in view among rows of different heights and keeps the reading place when rows load above.
- df429d5: `serveRows` and `connectRows` let a worker hold, sort and filter the rows of a grid, so the page stays responsive.
- e084f65: `Handoff` has a spec: work that passes from an agent to a person or to another agent.
- bd016f6: Add the Highlight spec as `@culmen/core/specs/highlight`. `findMatches` finds the words of a search in a text, in any case and with or without accents, and `markPassages` splits a text around its passages.
- 59a7814: Add the InlineEdit spec as `@culmen/core/specs/inline-edit`, and its text as `inlineEditMessages`.
- 379332f: Add the Listbox spec as `@culmen/core/specs/listbox`.
- 4c9ac75: `LiveView` has a spec: the screen an agent works on, which a person can take over and give back.
- 3304899: Add the McpAppFrame spec as `@culmen/core/specs/mcp-app-frame`.
- 808f320: Add `@culmen/core/adapters/mcp-app`, the host side of MCP Apps without a framework. `createMcpAppHost` carries the messages, and `mcpAppSandbox` writes the page that keeps the app apart.
- 51e81f7: `MemoryPanel` has a spec: what an agent remembers, which a person can correct.
- 382bc4b: Add `Passage`, a range in the plain text of some content with an optional quote. `passageOf` makes one from a selection, `passageRanges` and `passageBoxes` find it in the DOM, and `passageFinder` finds it by its quote after the text has shifted.
- 0a68613: `PermissionRules` has a spec: what an agent may do, has to ask for and may never do.
- f92ed68: `@culmen/core/engines/pivot` groups rows and columns and summarizes them. `createMemoryPivot` answers from an array with a cell for each group and each total, as a sum, count, average, lowest or highest value. It works in short slices, so 100,000 rows do not hold up the page. A server can answer the same `query` with `GROUP BY ROLLUP (rows), ROLLUP (columns)`.
- fc3950f: `createPivot` in `@culmen/core/engines/pivot` orders the cells of a `PivotSource` into groups, subtotals and columns for a grid. It sorts groups in short slices, asks again only when the fields or filters change, and drops an answer that a newer layout has replaced.
- 7f677e0: Add the PlanReview spec as `@culmen/core/specs/plan-review`, and `comparePlans`, which finds the steps that were added, removed, reworded or moved between two versions. `planReviewRow` in `@culmen/core/engines/runs` turns the plan request of a run into its props.
- 9a1ad29: Add the Rating spec as `@culmen/core/specs/rating`.
- c6cfb0b: Add the Reactions spec as `@culmen/core/specs/reactions`. `reactionPurposes` holds seven emoji with a meaning, such as OK, seen, in progress and done, and `describeReaction` names a reaction and who set it.
- b8fec10: Add the RequestInbox spec as `@culmen/core/specs/request-inbox`. `requestRows` in `@culmen/core/engines/runs` turns the open requests of the run log into its items.
- 9878f9c: Add the ResourceTimeline spec as `@culmen/core/specs/resource-timeline`, and the layout of events in rows of people, rooms or machines in `@culmen/core/engines/time`.
- 7d2bec5: Add the RunTimeline spec as `@culmen/core/specs/run-timeline`. `runTimelineRows` in `@culmen/core/engines/runs` turns the run log into its items.
- 7a9ad62: Add the RunTree spec as `@culmen/core/specs/run-tree`. `runRows` in `@culmen/core/engines/runs` turns the run log into its items.
- 0ebc0de: Add the events of a calendar to `@culmen/core/engines/time`. `moveEvent` moves an event to another time, day or resource, and keeps its length and the way its times are written.
- 27ce450: Add the Scheduler spec as `@culmen/core/specs/scheduler`, the layout of events by day, week and month in `@culmen/core/engines/time`, and `@culmen/core/engines/time-primitive`, the drag, focus and keyboard behavior that every framework package renders.
- c5ad1bb: Add the SegmentedControl spec as `@culmen/core/specs/segmented-control`.
- 3fcda49: Add the TagsInput spec as `@culmen/core/specs/tags-input`.
- 1f268ef: Add the tasks of a Gantt chart to `@culmen/core/engines/time`. `planTasks` works out the slack and the critical path of linked tasks. `move` on the plan says which other tasks a move pushes, over weekends and holidays, before anything changes.
- a914721: Add `@culmen/core/engines/time`: calendar intervals in any time zone, a time scale that places ranges and ticks as fractions of its length, and grouping of events by day, week or month.
- c07eb3c: Add the Timeline spec as `@culmen/core/specs/timeline`, and `timelineSections`, which groups and labels dated events in a time zone and a locale.
- dd66548: Add the TypingIndicator spec as `@culmen/core/specs/typing-indicator`, and `describeTyping`, which says who is typing.
- bf02505: Add the UsageBudget spec as `@culmen/core/specs/usage-budget`. `usageRow` in `@culmen/core/engines/runs` reads the tokens or the cost of a run and everything below it.
- 71e578c: Add the VirtualList spec as `@culmen/core/specs/virtual-list`.
- 667c9ea: `VoiceInput` has a spec, and `recordVoice` in `@culmen/core/engines/voice` records the microphone and reports how loud it is.
- c13c5af: `watchHint` in `@culmen/core/controls` says when to show the name of a button that has only an icon: after a short hover, at once after another one, and on keyboard focus.
- dbab76c: The specs of `Stat`, `Sparkline`, `Chart`, `Table`, `DataTable` and `FilterBar` list their `data`, so an agent can draw the first five. `getRowId` of `DataTable` is optional.
- 3aa9685: `DataGrid` can draw its rows as a tree with `isOutline`, from the `outline` that the source gives each row. People open and close a row with rows inside by pressing it or with the arrow keys. `bands` on a column names the headers above its own, and columns side by side share a band.
- 1ce65a3: The docs describe a new block, Data workspace: saved views, filters and groups above an editable grid of orders, with an agent's staged changes.
- 0223b67: The DateRangePicker spec lists `setValue`, so an agent knows how to pick a range: it gives the first and the last date as two values.
- 10db628: `@culmen/core` finds the words that changed inside a replaced line, pairs a removed line with the added line that replaces it, folds long runs of unchanged lines and colors the code of each side of a diff. `diffHunks` gives every hunk of a patch a key that stays the same when lines before it come or go, so an app can stage each hunk as one change.
- 779d804: DiffView can fold long runs of unchanged lines behind a button that says which lines it holds: set `fold`. Pass the whole file as `newText` or `oldText`, and the lines the patch leaves out can be opened too. `openFolds` and `onOpenFoldsChange` control the open folds.
- a037504: A person can keep or undo each change in DiffView. Stage one change per hunk of `diffHunks` with `createStagedChanges`, then pass `changes`, `onKeep` and `onUndo`. DiffView shows whether each change is waiting, saving, kept, undone or could not be saved, says the result to screen readers, and never edits text itself.
- 4a2bc15: DiffView colors code by the language in the file name, or the one in `language`, and `highlight` takes another highlighter or `null` for plain text. `layout="split"` puts a removed line beside the line that replaces it, and falls back to one column when there is no room for two. `words` underlines the words that changed inside a replaced line. Code now reads left to right on a right-to-left page.
- 1987623: The specs of `Stack`, `Grid`, `Card`, `Heading`, `Text`, `Link`, `Badge`, `Alert`, `Separator`, `Avatar` and `Tabs` list their `data`, so an agent can lay out a page with them.
- 1a28ac0: `Icon` draws file types too, so `FileIcon` and `FileIconProvider` are gone. Write `<Icon icon={fileTypeIcon("src/app.tsx")} decorative />`, with `fileTypeIcon` from `@culmen/icons`, and drop the imports of `@culmen/css/file-icon.css` and `@culmen/icons/files.svg`. The `culmen-file-icon` class and `--culmen-file-icon-size` are now `culmen-icon` and `--culmen-icon-size`.

  The 78 file types have Culmen's own drawings: a colored mark for lists, a line page, a filled page and two 3D pictures. `--culmen-icon-file` draws them all in one color. `fileTypeIcon` returns names such as `file-type-typescript`, and `fileTypes` lists the types in place of `fileIconNames`.

- ae9d91d: Describe the Interactive responses block.
- d9c7aaa: Agents can draw IconButton with A2UI: its spec lists the content it takes, and the Culmen catalogue has it.
- c7be878: Every component that takes an icon accepts a name or an icon imported from `@culmen/icons`. `Icon` takes it as `icon`, which replaces `name`. `twoTone` colors the part that carries the meaning, and `animated` plays the icon's motion once on hover and keyboard focus, over the new `duration.icon` token.
- 93dc7ac: `keepEqual(last, next)` returns the last value when the next one is equal, and otherwise keeps the parts that did not change. Use it to stop an equal copy of some data from drawing a page again. `keepEqualItems(last, next)` does this for a list whose items have no id, so the items that stay are kept when the first one leaves.
- 363a51d: Two larger spacing steps, `--culmen-space-16` (4rem) and `--culmen-space-20` (5rem), for space between page sections. The `gap` of Stack and Grid now takes every whole step from 0 to 20. No existing value changes.
- 56f211e: MessageActions is now hidden at rest. It appears while the pointer is over the element that directly holds it, on focus, once rated, and always on touch screens. Give each message its own element, or set `visibility="always"` to keep the row shown as before. It takes the app's own `actions`, and shows copy, retry and rating only when the app handles them.
- ff5584c: `ConversationWindow` is now `MessageFeed`. The old name is gone.

  To move over:

  - Import `MessageFeed` from `@culmen/solid/message-feed`, `message-feed.css` from `@culmen/css`, and the spec from `@culmen/core/specs/message-feed`.
  - In your own CSS, `culmen-conversation-window` in class names and custom properties becomes `culmen-message-feed`.
  - In core, `windowConversation` is now `windowMessages`, and the type of what it returns is `MessageWindow`.

- c5a5b63: `Branch` is now `MessageVersions`, because it steps through the versions of a message. The old name is gone.

  To move over:

  - Import `MessageVersions` from `@culmen/solid/message-versions`, `message-versions.css` from `@culmen/css`, and the spec from `@culmen/core/specs/message-versions`.
  - In your own CSS, `culmen-branch` in class names becomes `culmen-message-versions`, and `--culmen-branch-fg` becomes `--culmen-message-versions-fg`.
  - `branchMessages` is now `messageVersionsMessages`, and translation keys start with `messageVersions.` instead of `branch.`.

- 80e47a3: The specs of `Progress`, `Meter`, `DescriptionList`, `Accordion`, `Empty`, `Item` and `Stepper` list their `data`, so an agent can use them.
- 2120636: `Progress`, `Meter`, `DescriptionList`, `Accordion`, `Empty` and `Item` are now also components that draw the whole thing from props, such as `<Progress label="Uploading" value={40} />`. Their parts work as before.
- 0febcfd: A spec can set `needsApp` when what a person does in the component reaches only the app. The A2UI catalogue leaves such a component out, and its docs page says so.
- 2d411d1: `IconProvider` is gone, because every icon draws with no setup, and components such as Dialog, Alert, Calendar and Toast import the ones they draw. Remove `<IconProvider sprite={sprite}>` around your app and the import of its sprite. Give `Icon` an icon imported from `@culmen/icons`, such as `<Icon icon={approvalIcon} decorative />`, or keep giving a name. For filled icons, import them from `@culmen/icons/filled`. The sprites are still in `@culmen/icons` for markup you write yourself.

  `alertIcons`, `toastIcons`, `planStepIcons`, `toolCallIcons` and `agentStatusIcons` in `@culmen/core` now hold the drawings instead of their names. Read `.name` for the name.

- 74eb2eb: Components that show how far work has got share one prop name, `status`, and one set of words.

  To move over:

  - ToolCall and AgentStatus take `status` instead of `state`, and carry `data-status` instead of `data-state`.
  - ToolCall: `input-streaming` is now `preparing`, `awaiting-approval` is `waiting`, and `succeeded` is `done`. A tool call in a `ChatMessage` has `status` too, so convert messages you have stored. The AG-UI and TanStack AI adapters give the new words.
  - AgentStatus: `working` is now `running`, and `error` is `failed`.
  - TerminalOutput: `succeeded` is now `done`.
  - A step of a Plan: `active` is now `running`.
  - An attachment: `error` is now `failed`.
  - In core, `ToolCallState`, `toolCallStates` and `ToolCallNextState` are now `ToolCallStatus`, `toolCallStatuses` and `ToolCallNextStatus`. `AgentStatusState` and `agentStatusStates` are now `RunStatus` and `runStatuses`. `ToolCallStateName` from `@culmen/solid/tool-call` is now `ToolCallStatusName`.
  - In `@culmen/core/engines/runs`, the event `run.state` with `state` is now `run.status` with `status`, and a run takes the same words as AgentStatus. Convert run logs you have stored, with the tool calls and plan steps inside them.
  - Translation keys follow the words, such as `toolCall.done` and `agentStatus.running`. The texts are the same.

- c199128: Describe the Project planner block.
- bf97a1f: Question picks an answer with the keys 1 to 9 while focus is inside it, and shows each answer's number.
- b19bc45: The docs describe a new block, Record page: one order with its status, actions, items, timeline and customer details.
- 9e884fb: A spec's `data` can describe rows with any fields, `{ type: "list", of: "row" }`, and how many items a list takes with `most`. `checkData`, the A2UI catalogue and `a2uiProps` follow both.
- dbe2bc0: Two adapters fill the run log. `createAgUiStream` and `createAgUiPort` from `@culmen/core/adapters/ag-ui-runs` read AG-UI 1.0, with subagents, interrupts, shared state, activities and token usage, and send the answers back. `createAcpClient` from `@culmen/core/adapters/acp` does the same for Agent Client Protocol 1, with child sessions, plans, permission requests, questions, context use and cost. The same run gives the same state through both, apart from usage, which the two report differently.

  A tool call that names its message before the message has text no longer loses that text in `applyAgUiEvent`.

- 6e580b3: The run log withdraws an open approval about a plan or a step once a newer version of the plan changes it. A comment can be reopened with `comment.reopened`. The Agent Client Protocol adapter also sends open comments on steps that are no longer in the plan.
- a3ba707: The run log in `@culmen/core/engines/runs` holds what a plan review and a budget need:

  - An approval can say what it is about, such as a plan version, and list the options the agent offers. A question can say that it takes a typed answer with `other`. `decide()` records only an answer that fits the request, and always records a refusal.
  - A plan version or artifact version keeps its text once reported, so an agent cannot change what a person was asked about.
  - Costs are kept per currency. A usage event takes `cost` as `{ amount, currency }` to add, or `totalCost` for the total so far. `usage.cost` in the state is now `usage.costs`.
  - Usage can say how full the context window is, a run can be renamed with `run.titled`, a comment can be resolved, and a snapshot can replace a whole conversation.

- 81689e0: `@culmen/core/engines/runs` answers the questions an agent dashboard asks. `requestItems` puts the request that blocks the most agents first, `runTree` nests runs under the run that started them, `usageOf` adds up a run and everything below it, and `commentsOn` and `anchorStatus` keep a comment with its plan step when the plan changes.
- edf0fc0: The run log withdraws an open approval when the message or tool call it asks about changes, so the agent has to ask again. A request can carry `source`, data its adapter needs to answer it.
- 97ff1d9: `createRunPlayer` in `@culmen/core/engines/runs` plays a recorded run frame by frame, at any speed, and stops at its end.
- cf24176: Add the Run replay block, which plays a recorded run and shows its conversation, plan and requests as they were at each moment.
- b0318f5: `createRunReplay` in `@culmen/core/engines/runs` takes a run log to any moment, steps from one change to the next, and plays it with long waits cut short.
- ac78130: The run log records who took over a run and when they gave it back, with `control.taken` and `control.returned`. `openTakeover` says who holds a run now, and a run port can support `give-back`.
- a9e2dad: The state of a run in `@culmen/core/engines/runs` now holds when it and each of its tool calls worked, waited and failed.
- 9bfbe87: The ScrollArea thumb changes color under the pointer and while it is dragged. Set the color with `--culmen-scroll-area-thumb-hover`.
- 7be443f: Select can pick several choices with `multiple`, put a search field at the top of the list with `searchable`, and show a clear button with `clearable`. A choice's `group` lists it under a heading.
- 98f68ea: Component summaries are short, so the docs index and search results are quicker to read. A spec can list the finer points of how a component behaves in `behavior`, and its docs page shows them under Behavior.
- e051e84: The specs of the buttons and form controls list the `actions` an agent can take, with their inputs.
- f0ceebd: `@culmen/core/engines/operate` holds the changes agents propose or make until a person keeps or undoes them. `createStagedChanges` works for a grid cell, a form control or a part of a file, undoes one agent without touching what a person changed since, and never overwrites a value that changed elsewhere without asking.
- 3420a9b: `Stat.Label` takes `href`, which makes the whole stat one link named by its label.
- 14aac47: `browserStorage` from `@culmen/core/url-state` keeps settings such as a collapsed sidebar in local storage, through `createUrlState`. A page rendered on a server hydrates with the defaults first, then takes the state from the URL or from storage. A custom source can say what the server read with `readOnServer`.
- 426a014: DataTable has a `loading` prop: placeholder rows until the first rows arrive, then the rows stay while a line under the header pulses. The table is marked busy and the wait is announced.
- f9ea98e: DataTable rows can expand: `rowDetail` renders detail in a full-width row under a row, `rowExpandable` leaves rows out, and `expanded`, `defaultExpanded` and `onExpandedChange` control which rows are open.
- 88ba71c: With `selectAllRows`, DataTable offers to select every row once the page is selected. A `manual` table reports it with `onAllRowsSelectedChange`, controlled by `allRowsSelected` or `defaultAllRowsSelected`, and `bulkActions` gets it as a second argument.
- 5d90b61: Table and DataTable take `stickyHeader`, which keeps the column names and sort buttons in view while the rows scroll. Set `--culmen-table-header-inset` to the height of a pinned page header above the table.
- a24f8a9: DataTable columns can take `total`, which adds a totals row over every row that passes the filters. A `manual` table shows the values passed in `totals` instead.
- 4045af3: Describe the Team calendar block.
- d7fef03: TerminalOutput can follow the end of output as it arrives, number and mark its lines and fold long output behind a button.
- 7edfc8a: TextArea takes `grow`, which makes the field as tall as its text in browsers with `field-sizing`, and in Solid `characterLimit`, which shows how many characters are left and blocks the form while there are too many.
- 1579e13: Ctrl+Z, or Cmd+Z on a Mac, runs the latest undo of any Toaster on the page when no text field has focus. Wrap the action in `undoAction` to mark it: `action: undoAction({ label: "Undo", onAction })`. An undo runs once per toast, also when `dismiss: false` keeps the toast and both the button and the keys are used.
- 147fd99: Agents can draw ToggleGroup with A2UI, with Toggles inside it: its spec lists the content it takes, and the Culmen catalogue has it.
- 0ba0e97: `Card`, `Alert`, `Avatar` and `Tabs` are now also components that draw the whole thing from props, such as `<Card title="Plan" footer={actions}>`. Their parts work as before.

  The markup of `Avatar` names the person on the root, with `role="img"` and `aria-label`, so a screen reader reads the name and not the initials.

- 32feced: `Stat` and `Table` are now also components that draw the whole thing from props, such as `<Stat label="Revenue" value="$48,250">` and `<Table caption="Bookings" columns={columns} rows={rows}>`. Their parts work as before.

### Patch Changes

- b72062c: The Agent workspace block shows its file in ArtifactPanel, so a person can go back to an earlier version.
- 7abb679: A chart no longer draws or reads out a missing value as 0. A line or an area has a gap there, and the tooltip and the data table stay empty.
- 835956a: A press outside a Dialog no longer closes it once someone has changed a field in it. `closeOnOutsidePress` overrides this.
- 78bc0ad: CommandPalette renders long lists in steps of 50 commands, so it opens quickly with thousands. Typing now puts the best match first. A command can appear in more than one group.
- efc9729: Components fit narrow screens. A wide DataTable scrolls inside its own frame, now in a `culmen-data-table__scroll` element, instead of pushing the page sideways. The frame takes keyboard focus, so arrow keys can scroll it. With `stickyHeader` it does neither, because the header sticks to the page. Tabs wrap to a second row when they do not fit. Card, Item and Empty count their padding in the width you give them. The open panel of NavigationMenu and the calendar of the date pickers stay on the screen, and Calendar centers its months when they wrap or have room to spare.
- 7579984: An icon given by its name, such as `icon="search"`, draws with no setup, in `A2uiSurface` too. The first one that shows loads the drawings of every icon, and an app that only imports icons never downloads them. `@culmen/icons` exports `loadIcon` and `loadedIcon`.
- b99956b: An icon that changes, such as copy to copied, keeps the shapes both icons share and brings in the others. Imported icons do this best, because one given by name comes in whole. Nothing moves for people who ask for reduced motion.
- 4d5a2d9: Limit how much emphasis one block of Markdown formats. A block with more than 500 runs of `*` or `_` shows as plain text.
- 57f8507: Limit how deep Markdown nests. A block past the limit shows as plain text.
- 902cd5f: Markdown and CodeBlock change only the text that grew while a response streams. They used to rebuild the whole open list, table or code block on every token, which also lost a text selection inside it.
- 43b11ce: The specs and docs use one word for each idea: an agent gives a response to a prompt, and a person gives an answer to a request. The AI workspace block is now called Agent workspace.
- 128e77c: `OtpField` draws at most 32 boxes, and at least one.
- 2c342fc: Controls that say nothing at rest now stay out of sight until the pointer or the focus is on the part they belong to: Copy on CodeBlock, the menu on a Board card, Restore on Checkpoint and Comment on a step of PlanReview. They keep their place, so nothing moves, and a device with a touch screen always shows them.
- b7051dc: A run log that is made from saved events skips an event of a type it does not know. Before, such an event emptied the run.
- d5e9bc3: MessageFeed keeps the reader's place when older messages load above, and when a message above the view turns out taller or shorter than expected. A reader at the newest message stays there.
- 29d40f4: TextArea takes `submitShortcut="mod+enter"`, so Ctrl+Enter or Cmd+Enter submits its form.
- Updated dependencies [03133c9]
- Updated dependencies [1a28ac0]
- Updated dependencies [bde4b3f]
- Updated dependencies [5c2d57f]
- Updated dependencies [7579984]
- Updated dependencies [350957f]
- Updated dependencies [e1bb1fd]
  - @culmen/icons@0.4.0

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

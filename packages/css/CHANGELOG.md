# @culmen/css

## 0.8.0

### Minor Changes

- dcfc94a: Add CodeField, a field for writing SQL, formulas, JSON and other code. It colors the code, suggests completions at the cursor and marks problems on their lines.
- 72cace7: Add `log-viewer.css`.
- 5d86ac3: Add the NotificationCenter stylesheet as `@culmen/css/notification-center.css`.
- 83d551a: Add `notification-settings.css` for the topics and ways of a NotificationSettings.
- ed777c1: Add `org-chart.css`, which draws a chart in a wide container and an indented list in a narrow one.
- 463ff3c: Add `pdf-viewer.css`.

### Patch Changes

- @culmen/tokens@0.8.0

## 0.7.0

### Minor Changes

- 4895822: Add ActionGroup, a row of buttons from a list of actions. In a narrow place the main action stays and the rest folds into a More menu.
- 89f396c: ActivityLog shows an UndoDeadline on each entry with `undo`, and reports a press to `onUndo` or `onExtend`. An entry with an `id` keeps its row and its focus when it changes.
- c53a96d: Conversation shows a Quote button beside text selected in a message when the app gives it `onQuote`, and passes the text as Markdown. `quotePrompt` puts it before a draft, and PromptEditor then keeps the caret at its place in the draft.
- 961b6da: Add the Checklist spec as `@culmen/core/specs/checklist`, `checklistProgress`, which counts the tasks that are done, and `checklist.css`.
- 017d27c: Add the Coachmark spec as `@culmen/core/specs/coachmark`, and `coachmark.css`.
- 1f4b157: Add `access-list.css`.
- 857ce21: Add `ai-label.css`, which styles a label for content that AI wrote, edited or made.
- 31ce380: Add `change-history.css` for the changes of one record, with the values before and after.
- a896e11: Style the menu that saves a chart.
- 230268b: Style the points of a scatter chart.
- 836198a: Style a waterfall chart, with filled increases and outlined decreases.
- 9db8b7a: Style the zoom controls of a chart.
- fcaf21f: Add `chat-widget.css`. Toasts in the same bottom corner stay clear of a chat widget.
- 54de3aa: Add `comment-layer.css`, the pins and outlines of the parts of a screen that have comments.
- 4be820b: Add `copy-button.css`.
- 08a6456: Add `data-import.css` for the steps of an import.
- 33758f2: Add the DateTimeField stylesheet as `@culmen/css/date-time-field.css`.
- 1205be3: Add `field-list.css`.
- d89e866: Add `form.css` for Form, with the stylesheets of the controls it draws.
- 987a044: Add `job-tray.css` for the button and the list of background work.
- 8c7ce72: Add `json-view.css`.
- 918cf85: Add `load-state.css`.
- 80eb6f2: Add the PageHeader stylesheet as `@culmen/css/page-header.css`.
- aba4831: Add `period-picker.css`. The field looks like DatePicker and uses its CSS variables.
- 6dd3bfd: Add `phone-field.css`. The field looks like InputGroup and uses its CSS variables.
- 3a66e40: Add `record-list.css`, which also loads the styles of the search field, filters, saved views and notices of a RecordList. Load `data-table.css` or `data-grid.css` beside it.
- b11c7a0: Add `reorder-list.css`.
- 45f0ccf: Add `repeat-field.css`. The controls inside use the styles and variables of their own components.
- 0accfa8: Style Sankey. `--culmen-sankey-flow` and `--culmen-sankey-node` set its colors.
- eabc059: `scheduler.css` styles the agenda of Scheduler, with its days, headings and empty lines.
- 06331ff: `scheduler.css` styles the mark of an event that repeats and the question which occurrences a change means. It imports `repeat-field.css` for the form.
- ce7320e: Add `sign-in.css`.
- 886ba43: `sources.css` styles the score of a source.
- 881b3c6: Add `table-of-contents.css`.
- 77774e3: Add the Time stylesheet as `@culmen/css/time.css`.
- 09346eb: `tree.css` loads the styles of Menu for the menu of moves, and keeps the text of a row from being selected while its item can move. It also shows where a dragged item lands.
- 132e938: Add the TreeSelect stylesheet as `@culmen/css/tree-select.css`.
- c753d92: Style Treemap, with colors that keep the names of its cells readable and an outline for each cell in forced colors.
- 4591435: Add `undo-deadline.css`, for an Undo button with the time that is left.
- 17bd172: Add `whiteboard.css`: the look of a whiteboard with its notes, text, shapes and frames.
- ed492f3: DataGrid takes `columnResize` and `columnMove`. People drag the edge of a header to change the width of its column, drag the header to move it, or do both from the new Column options menu with the keyboard or by touch. `columnOrder` and `columnWidths` hold the result, each with a default and a callback, so an app can save them. Set `minWidth`, `resizable` or `movable` on a column to limit it.

  `arrangeColumns` of `@culmen/core/engines/grid` now needs a `key` on each column.

- ae4681e: DataGrid takes `exportFormats` and `toolbar`. With `exportFormats`, an Export button writes every row that passes the filters to a CSV or Excel file, also the rows that are not loaded yet, or only the rows of the selected range. `exportValue` on a column says what goes into the file, `exportName` names it, `exportLimit` sets the most rows, and `onExport` lets the app make the file itself. `toolbar` puts controls such as a FilterBar above the headers. `grid.exportTable` gives the same rows to `writeExport` without the component.
- f444af8: DataGrid shows a gray bar in each cell of a row that is still loading.
- 5ff3e2d: DataTable takes `columnResize` and `columnMove`. People drag the edge of a header to resize its column and the header itself to move it, or use the options button in the header, which also works by keyboard and touch. Keep the result with `columnOrder` and `columnWidths`, set a first `width` and a `minWidth` on a column, and set `resizable` or `movable` to false on one that must stay.
- 9a01e7a: DataTable takes `exportFormats`. A button in the toolbar writes the rows to a CSV or Excel file, all of them or only the selected ones, as they are filtered, sorted, grouped and nested, with the columns that are shown. A manual table takes `exportRows` to read the rows of every page, `onExport` lets an app make the file itself, and a column takes `type` so that a day is exported without a time.
- 42fd39d: DataTable fits a phone. Set `essential` on the columns that must stay, and when the table is narrower than `--culmen-data-table-breakpoint`, 40rem unless you set it, the other columns fold into a list of names and values under each row. A Sort by field sorts by the folded columns, and their totals get a row of their own.
- fffc7c0: Heatmap colors values on both sides of 0 on a two-sided scale: 0 is neutral, two colors mark below and above, and both sides use the same size of step.
- 996f3f3: MessageFeed takes `loadFailed`. It says that earlier messages did not load and offers to try again, and scrolling asks for nothing until then.
- a120493: Meter takes `shape="arc"`, which draws a gauge with the value inside it. `--culmen-meter-size` and `--culmen-meter-thickness` set its size.
- 07380e1: DataTable takes `getSubRows`, which puts rows under a row, to any depth. They open from the first cell, sort inside their parent, are selected with it, and a filter keeps the rows above a match. Set `--culmen-data-table-indent` to change how far each level moves in.
- ce24585: PageHeader takes `start`, a control before the title, and `children`, a row for what must stay in reach, such as a search field and a view switch. Around an ActionGroup, its actions stay beside the title on a phone.
- acd8b7b: Progress takes `shape="ring"`, which draws a ring with the value inside it. `--culmen-progress-size` and `--culmen-progress-thickness` set its size.
- 2085567: PromptEditor offers prompt templates in its `/` list when the app gives it `templates`. Picking one selects its first `{{blank}}` and a status counts the blanks left. `promptBlanks` lists the blanks of a prompt.
- a6d73fe: A `.culmen` root shows high contrast colors, in light and dark mode, when the device asks for more contrast. Text reaches 7:1 on every background and lines reach 3:1. Set `data-contrast="more"` on the root to always use them or `data-contrast="standard"` to never do so. An app that overrides a color by hand sets its high contrast value too. `defineTheme` works both out. An app that loads `tokens.css` alone adds `@culmen/tokens/contrast.css`. The filled part of Slider, RangeSlider, Rating and AudioClip takes `--culmen-color-accent-filled`, which is the text color in high contrast. An invalid slider takes `--culmen-color-danger-filled`.
- 0d00ec2: Whiteboard has connectors: lines with corners, curved or straight, that join two objects and follow them. People draw them, join them to another object and write on them by pointer or by key.
- 631daa5: Whiteboard holds images. Given `uploadImage`, people choose, paste or drop them, and `resolveImage` says which addresses may load.
- 85cfdd8: Whiteboard takes `kinds`: an app's own objects, such as a task card, each with a tool, a drawing and something that opens it.
- 77887cb: Whiteboard has a pen: people draw by hand in the colors of the board and three thicknesses, and move, resize, copy and undo a drawing like any other object.
- 1ad4f80: Whiteboard shows other people. `people` says where each one points and what they have selected, and `onPointerChange` tells the app where this person points.
- a8b6be9: Whiteboard stays quick with thousands of objects in view: when more than 400 are, it paints them as one picture, and pressing, dragging and the keyboard work the same on it.

### Patch Changes

- 5ce21a7: A date in a RequestForm or an A2UI surface is a DatePicker, and a time alone in an A2UI surface is a TimeField. Each loads when it first shows.
- ec4a23f: The Allow of a high-risk ApprovalRequest is an outlined danger button until the first press, and filled while it asks for the second.
- 9d8b4e5: ArtifactPanel draws one line under its views in place of two.
- 0dbd930: Button and ButtonLink keep their padding in a row that is too narrow, so let such a row wrap.
- 544f608: The current link of a LinkList is tinted blue like every other selected row, and `--culmen-link-list-current-fg` sets the color of its text.
- d99bade: DatePicker and DateRangePicker open their calendar as a sheet from the bottom edge on a phone, with days large enough for a finger.
- 6adf1ca: Dialog and AlertDialog have the large corners that Card, Alert and Toast have.
- 7c55b61: Dialog, AlertDialog and Drawer show the field that the focus wraps around to. A bottom Drawer opens at the start of its long text, and one with a handle draws a single focus ring.
- 726e2af: The checklists in a DocumentEditor have the look of Checkbox.
- fba1b70: Send in PromptInput is gray while there is nothing to send, as it is in PromptEditor. It carries `aria-disabled="true"` then, so copy the new markup if you use the CSS alone.
- dd27a6d: A pressed Toggle, a selected table row and the progress of a Gantt task can be read in high contrast mode.
- 7e56a5f: The label of a question or a group of controls fits the screen in Safari's engine after a phone turns from landscape to portrait.
- 75e137c: Toggles in a row have the border of the other controls, and a pressed one has a blue edge. The ToggleGroup spec sends a switch between views to SegmentedControl.
- d8015cf: ToolCall and ToolCallGroup show a call that waits for a person in the warning color and as "Waiting for you", as AgentStatus does.
- Updated dependencies [a7304c8]
- Updated dependencies [f031f04]
- Updated dependencies [604fcdf]
- Updated dependencies [a6d73fe]
  - @culmen/tokens@0.7.0

## 0.6.0

### Minor Changes

- d1a7725: ApprovalRequest and PlanReview say when an answer did not reach the agent, with `status="failed"` and `decision`, and `onRetry` sends the same answer again.
- d1a7725: ApprovalRequest takes the agent's own answers as `options`, and tells `onApprove`, `onDeny` and `onRevise` which one was pressed.
- 5f09e03: `ApprovalRequest` takes `targetStatus`, so a request about something that changed or is gone cannot be allowed and says why, and one that cannot be checked needs a second press. `outsideContent` lists what the agent read from outside the app on a high-risk request.
- 2f6e8cd: Checkbox takes an `error`, shown under its label and read out after it.
- b175ea8: CommandPalette takes a `model` that turns words into the actions an app offers with `operator.offer`. The answer is checked, the last row says what will happen, and nothing runs until the person chooses it. Each tool from `operator.agent().tools()` that an app offers now has `offered`, with its summary and a check for its inputs.
- 3b3861b: Add `Comments`, a panel of comment threads for people and agents. A thread stands beside the thing it is about, takes replies, mentions and reactions, and can be resolved and reopened. `createElementPlaces` tells the panel where things are on a page, and an app can give places of its own, such as for a canvas or an editor.
- 36e70c5: `--culmen-conversation-max` also works on an element around the Conversation, so a prompt box can share the width of the messages.
- 173cc15: People can refer to cells and rows of DataGrid with Alt+Enter, a button or a menu, through `surface` and `onRefer`. `createReferences().reveal` shows a reference in the grid after a sort, a filter or a page change, and moves the focus only for a person's press. A surface now gives the version of a target, and a reference that cannot be checked on this screen is `unknown` and not `missing`. A row source can give the position of a row with `locate`. A spec lists what people can refer to in `references`, and the docs show it.
- f6e67c1: Edges, lines and marks in the accent color use `--culmen-color-accent-border`, so a theme with a pale accent keeps them visible. It follows `--culmen-color-accent-bg` on the `.culmen` root, and a section below the root that overrides the accent sets both. An app that overrides `--culmen-checkbox-checked-bg`, `--culmen-radio-checked-bg`, `--culmen-switch-on-bg`, `--culmen-calendar-selected-bg` or `--culmen-approval-request-approve-bg` sets the matching `-border` property too.
- 1c999da: Add `button-link.css`, which gives a link the look of a button. In HTML you write by hand, use the classes `culmen-button culmen-button-link`.
- 033e390: Add `captions.css`.
- b2a2c89: Add `document-editor.css`.
- 629b7a6: Add `message-parts.css`, which also brings the styles of every component that MessageParts draws.
- 2fcede5: Add `prose.css`, which styles the plain HTML in a `culmen-prose` element.
- 1e9825f: Menus, dialogs and other popups are lighter than a card in dark mode. An app that overrides `--culmen-color-bg-surface`, `-bg-hover`, `-bg-pressed` or `--culmen-color-border-default` in dark mode, or on a section below the `.culmen` root, sets `--culmen-color-raised-bg`, `-raised-bg-hover`, `-raised-bg-pressed` or `-raised-border` too. The problem message of DataGrid and the status bar of Gantt take these colors as well, and no longer `--culmen-data-grid-rule`, `--culmen-gantt-rule` or `--culmen-gantt-bg`.
- e231775: Add `request-form.css`, for a form that an agent asks a person to fill in.
- 2b51c96: Add `tool-call-group.css`, which `message-parts.css` brings too.
- 04ce9fa: Add `voice-session.css`.
- 4b863e4: DataGrid opens rows. `href` on a column turns its cells into links: Enter opens one, F2 still edits the cell, and the links add no tab stops.
- 1528b8f: DocumentEditor marks the passages that people and agents comment on, and keeps each comment with its words while the text changes. A screen reader says which words are commented. Use it with `comments`, `onComment` and `onCommentsChange`, and with Comments beside it.
- 85be05b: DocumentEditor adds images from an address, and from files that a person chooses, pastes or drops when it gets `uploadImage`. It loads an image only from the address that `resolveImage` gives.
- 722311d: Typing / at the start of a line in DocumentEditor opens a menu that adds a heading, a list, a table and more.
- d564e41: With `editable`, a person can change the `action` of an ApprovalRequest before allowing it. `onApprove` now gets the action as it stands, so run that text.
- e404325: Invisible characters, characters that change the direction of text and unusual spaces show as codes, such as `U+202E`, in CodeBlock, DiffView, the code of Markdown, and the names in ToolCall and ApprovalRequest. Copying a CodeBlock gives the original text. ApprovalRequest takes the exact `action`, with an `actionLanguage` for its colors, says when it holds such characters, and then does not offer to allow it always. `splitHidden`, `hasHidden` and `writeHidden` in `@culmen/core` do the same for an app's own text.
- fbc0179: A month name in the Gantt that does not fit its part of the scale is left out instead of covering the next one.
- fde038d: The letters of large headings sit slightly closer together in Heading, Prose, Markdown and A2uiSurface. New tokens, `--culmen-font-letter-spacing-600`, `-700` and `-800`, go with the three font sizes of the same name.
- ab9e897: Markdown takes `code`, which draws each code fence, for example as a CodeBlock with a Copy button: `code={(block) => <CodeBlock {...block} />}`. The block keeps its element and its focus while the code streams. MessageParts in `@culmen/solid` shows code this way without being asked.
- 0793329: Markdown takes `diagram`, which draws `mermaid` fences in token colors. Pass `() => import("mermaid")`, version 13, which loads when a text first holds a diagram. MessageParts and GenerativeMarkdown pass it on.
- 0793329: Markdown takes `math`, which draws formulas as MathML. Pass `() => import("temml")`, which loads when a text first holds a formula. MessageParts and GenerativeMarkdown pass it on.
- 7e2c905: Markdown and GenerativeMarkdown take `size="lg"`, a reading size for documents. Markdown now takes its look from Prose. A Culmen component inside Markdown keeps its own look.

  **Breaking:** `--culmen-prose-code-bg`, `--culmen-prose-rule` and `--culmen-prose-link` replace the same three variables of Markdown. In HTML you wrote by hand, a `culmen-markdown` element needs the `culmen-prose` class too.

- 9ded0ca: MessageParts folds two or more tool calls in a row into the line of a ToolCallGroup. Give `toolCallSeconds` to say how long the calls of a line took. Calls that your own `toolCall` draws fold too, and stay in view while they wait for a person. `groupToolCalls` in the core puts the calls together.
- e461270: ApprovalRequest takes `onNeverAllow` beside `onAlwaysAllow`, and `rule`, which says in words what a lasting choice covers.
- 91d41b5: A step of a Plan can be `waiting` for the person or `canceled`.
- f329773: PromptEditor takes `dictate`, which shows the words in the field while a person speaks.
- 21a3c19: A DataTable column takes `nowrap`, which keeps its text on one line, so an id or a date does not break on a phone.
- e257529: Set `--culmen-toast-inset` on the toast region to keep toasts clear of something at the bottom of the screen, such as a prompt box on a phone.
- 3cef4ea: ToolCall has the status `canceled`. When a person stops a run, the Agent Client Protocol, AG-UI and chat adapters give it to every call that had not finished, so none of them seems to run on. The status stays after the next prompt, until the source sends a real result. `fromPiState` gives it to a call that Pi aborted. A stored AG-UI or TanStack call without a result shows as failed once the person has gone on, as it does with the AI SDK. Code that handles every `ToolCallStatus` now needs a case for it.
- b11d972: A ToolCall that is done shows a check without the word Done, which a screen reader still reads. The other statuses keep their words, and so does a `statusLabel` of your own. In your own markup, add `data-quiet` to hide the word.
- fd52939: VoiceInput takes `onListen`, which gets the sound in pieces while the person speaks.

### Patch Changes

- b0c135a: CodeBlock draws no empty bar over code that has neither a file name nor a language, such as the action of an ApprovalRequest.
- 841e50c: The thumbs of an open ColorPicker sit on the color they show.
- 6a2630a: Lay out a long text pasted into PromptEditor once instead of twice.
- d5e4269: InputGroup and NumberField keep room to type in a row that does not stretch them.
- c621e92: A field whose label is visually hidden no longer keeps an empty gap above the control, so it lines up with the buttons beside it.
- b134bf2: Markdown keeps its bullets and numbers in an app that uses Tailwind's reset. While a response streams, the caret sits at the end of the last line of a list, a table or a quote, so the page no longer moves when the response ends. Blocks inside a quote or a list item follow Culmen's spacing, and the gap after a task's checkbox is on the right side in right-to-left text.
- aa0142a: The `Body` of Drawer, Dialog and AlertDialog keeps a `tabindex` that the app sets, and a field that takes the focus stays clear of the edge of the scrolling content.
- 3435cb8: Prose and Markdown no longer slow down the rest of a large page. The browser skips their element rules for everything outside them.
- e65665a: A table in Markdown or Prose no longer breaks inside a word when its columns are narrow. It scrolls sideways instead.
- fe07bcb: Keep each part of a TimeField at least 24 pixels wide in every font.
- 4650bf0: A disabled button in a Toolbar looks disabled.
- Updated dependencies [fde038d]
- Updated dependencies [91ff13b]
- Updated dependencies [1e9825f]
  - @culmen/tokens@0.6.0

## 0.5.0

### Minor Changes

- 52043bd: Alert has a solid status icon, a dark title, a soft outline and no side stripe. It takes `actions` for buttons and `onClose` for a close button, with `Alert.Actions` and `Alert.Close` for other layouts.

  **Breaking:** `--culmen-alert-icon` replaces `--culmen-alert-title`. In HTML you wrote by hand, put `data-own-icon` on an alert whose icon is not a status icon.

- eb5325f: ApprovalRequest has a soft outline and no side stripe. A high-risk request sits on a light danger background and leads with a solid warning icon in place of the diamond. `--culmen-approval-request-icon` sets the color of the icon and the outline.

  **Breaking:** the markup now starts with an icon, so add that to HTML you wrote by hand.

- 17d8d7f: Attachments opens a file that is ready when the app gives `onOpen`, for example in a MediaViewer.
- 00beab1: Chart draws lines over bars when a series sets its own `kind`, a second axis with `axis: "end"`, and labelled lines for `targets`. `onPointPress` gives the row and series of a pressed point, by pointer, by keyboard and from the data table.
- 0dcd5f3: Conversation keeps its messages in a centered column of at most 48rem, so lines stay readable on a wide screen, and the log still scrolls from anywhere in it. Set `--culmen-conversation-max` to change the width, or to 100% to use all of it. MessageFeed keeps the full width unless the variable is set.
- c1900eb: Add `audio-clip.css`.
- 4da8e62: Draw radios and checkboxes as cards with `data-card`.
- e11a0b5: Style the presets and the clear button of the date pickers, and the month and year menus of Calendar.
- c5b7243: Give Drawer sizes, a header and a footer, and keep a small space around a left or right drawer on a wide screen. Set `--culmen-drawer-gap: 0rem` to put it against the edge.
- ff9e515: Style the Drawer handle, and keep Drawer, Toast and AppShell clear of the notch and home bar.
- 7bc2272: Add `emoji-picker.css`.
- d35228d: Add `file-viewer.css`, for FileViewer. In ArtifactPanel, an HTML page, a PDF, an image or a video fills the panel.
- 86a2b13: Add `flow-walkthrough.css`.
- 5bb9b98: Add `funnel.css`, which styles an ordered list of steps with a bar for each.
- a4369fb: Add `heatmap.css`, which styles a table with five color steps, a legend and row headers that stay in view while it scrolls.
- 57081cb: Add `image-cropper.css`.
- 96d5c8b: Add `link-preview.css`.
- 4f1f1e6: Style `culmen-markdown__mention` in `markdown.css`, with `--culmen-markdown-mention-bg` and `--culmen-markdown-mention-fg`.
- ae02109: Add `media-viewer.css`.
- 938b362: Style the days, the unread line and the loading sign of MessageFeed.
- 2143dbd: Style messages from several people.
- 5387634: Add `model-picker.css`.
- b45d360: Style the status of a server search in CommandPalette.
- 30a5dee: Style Menu and Select as bottom sheets on small touch screens.
- f8ec4f6: Add `qr-code.css`, which keeps every module of a QR code wide enough to scan.
- 1cae1c6: Add `query-builder.css`.
- fc9684a: Add `response-compare.css`.
- ea70df4: Add `scene.css`, which colors a scene from the theme and sizes it with `--culmen-scene-size`.
- bb00e58: Add `scope-switcher.css`.
- 0a552e4: Add `signature-pad.css`.
- a1ffe70: Style Stepper steps that can be pressed, have a description or need attention.
- dda6663: Let a row of tabs scroll sideways with a fading edge, and style the mark that closes a tab.
- c982969: Add `tour.css`.
- 535d872: Style the progress, problem and saved files of FileUpload.
- aa57fb5: ErrorSummary leads with a solid error icon and has dark text, a soft outline and no side stripe.

  **Breaking:** `--culmen-error-summary-icon` replaces `--culmen-error-summary-title`. The markup now starts with an icon, so add that to HTML you wrote by hand.

- 4b8edb7: The button that goes back to the newest output in Conversation, MessageFeed and TerminalOutput is now a round arrow with an accessible name and a tooltip. MessageFeed shows the number of new messages beside the arrow. `jumpLabel` sets the accessible name.
- 384140d: LiveView takes a `tree` of what the screen shows and draws it as real controls over the picture, so a person can read the screen with a screen reader and use it by keyboard. Their input goes out through `onScreenInput`, and `focused` moves focus with the real screen.
- ff8426e: Markdown reads a link to the `cite:` scheme, such as `[1](cite:retry-guide)`, as a citation. Pass `citation` to Markdown or GenerativeMarkdown to draw it, for example as an InlineCitation that previews its source.
- 7690d2d: Message says when it is `sending` or `failed`, with the reason in `error` and a button to try again when the app gives `onRetry`.
- d77a6ed: Add `Drawer.Body`, `Dialog.Body` and `AlertDialog.Body`. Put the content in one, and only the content scrolls, between the title and the buttons.

  **Breaking:** Content outside a body scrolls the whole panel, with its title and buttons. Put it in a body to keep them in place.

- 58893c0: The panels of Accordion and Collapsible open and close smoothly, and turn back from where they are when a person changes their mind halfway. With reduced motion they open and close at once.
- f9401e8: Every control that has a hover color now has a pressed color too, from the new `--culmen-color-bg-pressed` token. On a touch screen it takes the place of the browser's tap flash.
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
- 43e298a: Reactions opens the whole EmojiPicker with `anyEmoji`. `onReact` then gets the name of the emoji as `label`.
- a42ace6: PlanReview and Handoff have a soft outline and rounder corners, and no side stripe.
- 6b61cce: Empty shows a scene in its media at the scene's own size, without the tile behind it.
- 33f30af: Sidebar suits a list of chats: groups collapse from their label, `SidebarSections` lets people reorder them, links can be `unread`, `Sidebar.ItemMenu` gives a row a menu that appears when needed, and `Sidebar.Selection` selects several rows.
- f06bb65: Conversation, MessageFeed and RequestInbox take a `connection` of `live`, `catching-up` or `offline`, and say so once a break has lasted a second.
- db3f0cb: Keep toasts at the bottom of the screen above the footer of an open Drawer.
- cc88227: Toast has a solid status icon and rounder corners in place of the colored side stripe.

  **Breaking:** `--culmen-toast-accent` is gone.

### Patch Changes

- 99270f9: A screen reader no longer runs the time of an ActivityLog entry into its detail.
- 87470b1: Keep the title and the button of the Annotations panel in place while its comments scroll.
- aa526ab: A button on a touch screen shows its own pressed color instead of the browser's tap flash, and a long press no longer selects its label.
- 1f3bcca: A class on `Collapsible.Trigger` now overrides its styles whichever stylesheet loads first.
- b802de3: Keep the page still when a Select, Combobox, Sidebar or prompt menu is scrolled to its end.
- b9324d6: The agent's pointer in LiveView moves with the `normal` duration and `standard` easing tokens, so a theme can change it.
- 643f69e: MessageActions and the add button of Reactions also wait for hover on a laptop with a touch screen, where they were always shown. A tap on the message or keyboard focus shows them. Phones and tablets still always show them.
- c8e549a: Scroll only the options of a searchable Select, below its search field.
- Updated dependencies [f9401e8]
- Updated dependencies [807e259]
  - @culmen/tokens@0.5.0

## 0.4.0

### Minor Changes

- a596df7: `A2uiSurface` renders A2UI 1.0, with function calls in both directions, several catalogs on one surface, `@index`, `formatString` with functions, Markdown text, live regions and component weights. It no longer renders 0.9.

  To move over:

  - Pass what the agent sends to `receiveA2uiMessage`, which returns the new surfaces and a `reply` to send when there is one.
  - `onMessage` replaces `onAction` and gets every message for the agent. Set `agentFunctions` to let bindings and checks call the agent's functions and report their errors, which can both reveal what a person types before they submit it.
  - `catalogs`, a record from catalog id to components and functions, replaces `catalog`, `functions` and `actions`. A function is now an object with `run`.
  - `onDataChange` and `onMessage` pass `ChangeDetails`, and an edit can be refused.
  - In core, `resolveA2uiSurface` replaces `resolveA2uiNode`, and `runA2uiAction` replaces `createA2uiAction` and `runA2uiLocalAction`.
  - An action that an agent or the app presses no longer runs a function with `requiresUserActivation`, such as `openUrl`.

- 2ccf748: Attachments shows a picture for an attachment with a `preview`, which is an address or the image file itself. PromptInput gives the preview of the images a person adds.
- d7467aa: Avatar takes `presence`: online, away, busy or offline. Each has its own shape, and the accessible name says it.
- cca8bc4: Button and IconButton now change color while they are pressed.
- 657496e: Dialog and AlertDialog now grow from 98% instead of 96%, so a wide one moves less. When you move from one IconButton to the next, the next label shows at once and without motion.
- be4ac30: Checkbox takes `indeterminate`, for a checkbox that turns a list on or off while only part of the list is on. Agents set the options one by one while it is mixed.
- d0dd438: CodeBlock can number its lines, mark some of them, show a file name and fold long code behind a button. Copy still copies the whole code, and selected text carries no line numbers.
- 2f66fdc: CodeBlock, DiffView and TerminalOutput keep their header in view while the page scrolls past a long block, so the copy button, the file name and the command stay in reach.
- 057d503: Combobox can pick several choices with `multiple`, shown as removable chips. A choice's `group` lists it under a heading, `search` loads choices from a server as the user types, and `onCreate` offers to create the typed text when no choice matches it.
- 9ef2030: Add `agent-presence.css`, the frame around a control an agent is using.
- 9e7f1b1: Add `annotations.css`, which styles comments beside a piece of content and the marks on the passages they are about.
- 876a188: Add `artifact-panel.css`, which styles the place where a person reads what an agent made. Its actions fold into one menu when the panel is narrower than 30rem.
- 7a18009: Add `autocomplete.css`.
- dd63936: Add `avatar-group.css`.
- 4f6c99e: Add `board.css`, for cards in columns.
- d75a996: Add `change-review.css`, the styles of a list of changes to keep or undo.
- 923c5f0: Add `checkbox-group.css`, the styles of a labelled group of checkboxes.
- b5328d9: Add `color-picker.css` for ColorPicker: the field, its swatch and the popup.
- f8837f8: Add `dashboard-grid.css`, for tiles on a grid that becomes one column in a narrow space.
- 4c815a9: Add `data-grid.css`.
- 0198964: Add `file-preview.css`, a square that holds a picture or a file icon.
- 750a376: Add `flow-canvas.css`, for nodes and the links between them on a canvas that pans and zooms.
- 73078d2: Add `gantt.css`, for a table of tasks with a timeline.
- 942b73e: Add `generative-markdown.css`.
- e084f65: Style Handoff.
- bd016f6: Add `highlight.css`, which gives marked words a background, also in forced colors.
- 59a7814: Add `inline-edit.css`.
- 379332f: Add `listbox.css`.
- 4c9ac75: Style LiveView, the screen an agent works on.
- 3304899: Add `mcp-app-frame.css`.
- 51e81f7: Style MemoryPanel.
- 0a68613: Style PermissionRules.
- fc3950f: Add `pivot-table.css`.
- 7f677e0: Add `plan-review.css`, which styles a plan under review with its changes, comments and answers.
- 9a1ad29: Add `rating.css` for Rating: stars drawn on native radio buttons.
- c6cfb0b: Add `reactions.css`.
- b8fec10: Add `request-inbox.css`, which styles the list of requests that wait for a person.
- 9878f9c: Add `resource-timeline.css`, for bookings along the time with a row for each person, room or machine.
- 7d2bec5: Add `run-timeline.css`. Its waits are striped and its failures taller, so no status depends on color.
- 7a9ad62: Add `run-tree.css`, which styles agent runs inside a Tree.
- 27ce450: Add `scheduler.css`, for events on a day, week or month.
- c5ad1bb: Add `segmented-control.css`, a bar of native radio buttons that works without JavaScript.
- 3fcda49: Add `tags-input.css` for TagsInput: the field and its tags.
- c07eb3c: Add `timeline.css`, for a list of dated events grouped under their dates.
- dd66548: Add `typing-indicator.css`.
- bf02505: Add `usage-budget.css`, which adds the text under a Meter that says what is left.
- 71e578c: Add `virtual-list.css`.
- 667c9ea: Style VoiceInput.
- e12bef7: DataGrid takes `groupBy` and shows rows in groups that people can open and close. `collapsedGroups` controls which ones are closed.
- 3aa9685: `DataGrid` can draw its rows as a tree with `isOutline`, from the `outline` that the source gives each row. People open and close a row with rows inside by pressing it or with the arrow keys. `bands` on a column names the headers above its own, and columns side by side share a band.
- ecfd07a: People can select cells in DataGrid by dragging or with the keyboard, copy them to and from a spreadsheet, clear them, and undo their changes.
- 42b7005: DataGrid takes `staged` and marks the cells an agent wants to change. People keep or undo one change, or all of them at once.
- 779d804: DiffView can fold long runs of unchanged lines behind a button that says which lines it holds: set `fold`. Pass the whole file as `newText` or `oldText`, and the lines the patch leaves out can be opened too. `openFolds` and `onOpenFoldsChange` control the open folds.
- a037504: A person can keep or undo each change in DiffView. Stage one change per hunk of `diffHunks` with `createStagedChanges`, then pass `changes`, `onKeep` and `onUndo`. DiffView shows whether each change is waiting, saving, kept, undone or could not be saved, says the result to screen readers, and never edits text itself.
- 4a2bc15: DiffView colors code by the language in the file name, or the one in `language`, and `highlight` takes another highlighter or `null` for plain text. `layout="split"` puts a removed line beside the line that replaces it, and falls back to one column when there is no room for two. `words` underlines the words that changed inside a replaced line. Code now reads left to right on a right-to-left page.
- 1a28ac0: `Icon` draws file types too, so `FileIcon` and `FileIconProvider` are gone. Write `<Icon icon={fileTypeIcon("src/app.tsx")} decorative />`, with `fileTypeIcon` from `@culmen/icons`, and drop the imports of `@culmen/css/file-icon.css` and `@culmen/icons/files.svg`. The `culmen-file-icon` class and `--culmen-file-icon-size` are now `culmen-icon` and `--culmen-icon-size`.

  The 78 file types have Culmen's own drawings: a colored mark for lists, a line page, a filled page and two 3D pictures. `--culmen-icon-file` draws them all in one color. `fileTypeIcon` returns names such as `file-type-typescript`, and `fileTypes` lists the types in place of `fileIconNames`.

- 5c2d57f: Every icon also comes as a 3D picture, such as `@culmen/icons/3d/inbox.webp`, for empty states, onboarding and marketing. That one is straight, and `@culmen/icons/3d/inbox-tilted.webp` shows its side. Empty shows a picture in its media part at 8rem, without the tile behind it.
- c7be878: Every component that takes an icon accepts a name or an icon imported from `@culmen/icons`. `Icon` takes it as `icon`, which replaces `name`. `twoTone` colors the part that carries the meaning, and `animated` plays the icon's motion once on hover and keyboard focus, over the new `duration.icon` token.
- b99956b: An icon that changes, such as copy to copied, keeps the shapes both icons share and brings in the others. Imported icons do this best, because one given by name comes in whole. Nothing moves for people who ask for reduced motion.
- 363a51d: Two larger spacing steps, `--culmen-space-16` (4rem) and `--culmen-space-20` (5rem), for space between page sections. The `gap` of Stack and Grid now takes every whole step from 0 to 20. No existing value changes.
- 32a93df: Long words, such as email addresses, now wrap inside a `.culmen` root instead of running past the edge of a phone screen. Suggestions wrap onto more lines when their text is wider than the space.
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

- 10f72b3: `@culmen/tokens/theme.css` now loads Mona Sans, the typeface the tokens name, so Culmen looks the same everywhere with no font setup. Large text is drawn tighter, italics and other widths download only when a page uses them, and text keeps its place while the font loads. OtpField tells a capital I from a small l.

  To keep another typeface, override `--culmen-font-family-text` and `--culmen-font-family-heading`, and the browser downloads no Mona Sans file. A build that runs esbuild directly needs `--loader:.woff2=file`.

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

- 1a4d2e0: A long Dialog or AlertDialog keeps its title and actions in view while its content scrolls, and Dialog keeps its close button in view too. A long Drawer keeps its title. On a screen less than 30rem high they scroll with the content. Scrolling to the end of a Dialog, AlertDialog, Drawer, Popover, HoverCard or Menu no longer scrolls the page behind it.
- bf97a1f: Question picks an answer with the keys 1 to 9 while focus is inside it, and shows each answer's number.
- 2c342fc: Controls that say nothing at rest now stay out of sight until the pointer or the focus is on the part they belong to: Copy on CodeBlock, the menu on a Board card, Restore on Checkpoint and Comment on a step of PlanReview. They keep their place, so nothing moves, and a device with a touch screen always shows them.
- 9bfbe87: The ScrollArea thumb changes color under the pointer and while it is dragged. Set the color with `--culmen-scroll-area-thumb-hover`.
- 7be443f: Select can pick several choices with `multiple`, put a search field at the top of the list with `searchable`, and show a clear button with `clearable`. A choice's `group` lists it under a heading.
- 046076f: Everything that scrolls inside a `.culmen` root now has a slim scrollbar in the theme's colors, with no visible track.
- 3420a9b: `Stat.Label` takes `href`, which makes the whole stat one link named by its label.
- 426a014: DataTable has a `loading` prop: placeholder rows until the first rows arrive, then the rows stay while a line under the header pulses. The table is marked busy and the wait is announced.
- f9ea98e: DataTable rows can expand: `rowDetail` renders detail in a full-width row under a row, `rowExpandable` leaves rows out, and `expanded`, `defaultExpanded` and `onExpandedChange` control which rows are open.
- 88ba71c: With `selectAllRows`, DataTable offers to select every row once the page is selected. A `manual` table reports it with `onAllRowsSelectedChange`, controlled by `allRowsSelected` or `defaultAllRowsSelected`, and `bulkActions` gets it as a second argument.
- 5d90b61: Table and DataTable take `stickyHeader`, which keeps the column names and sort buttons in view while the rows scroll. Set `--culmen-table-header-inset` to the height of a pinned page header above the table.
- a24f8a9: DataTable columns can take `total`, which adds a totals row over every row that passes the filters. A `manual` table shows the values passed in `totals` instead.
- d7fef03: TerminalOutput can follow the end of output as it arrives, number and mark its lines and fold long output behind a button.
- 7edfc8a: TextArea takes `grow`, which makes the field as tall as its text in browsers with `field-sizing`, and in Solid `characterLimit`, which shows how many characters are left and blocks the form while there are too many.

### Patch Changes

- 10b301d: CommandPalette opens in the middle of the screen instead of at its left edge.
- 379dd12: A Drawer now follows the finger or pointer while it is dragged, instead of trailing behind it.
- efc9729: Components fit narrow screens. A wide DataTable scrolls inside its own frame, now in a `culmen-data-table__scroll` element, instead of pushing the page sideways. The frame takes keyboard focus, so arrow keys can scroll it. With `stickyHeader` it does neither, because the header sticks to the page. Tabs wrap to a second row when they do not fit. Card, Item and Empty count their padding in the width you give them. The open panel of NavigationMenu and the calendar of the date pickers stay on the screen, and Calendar centers its months when they wrap or have room to spare.
- 4ba92a1: Hover styles now apply only on devices that can hover, so a tapped control no longer keeps its hover color.
- d5e9bc3: MessageFeed keeps the reader's place when older messages load above, and when a message above the view turns out taller or shorter than expected. A reader at the newest message stays there.
- cd0935a: Text in form fields and prompt inputs is at least 1rem on touch screens, so iOS does not zoom in when a field gets focus.
- 29e64f0: The branch arrows of Tree and RunTree point the right way in right-to-left text.
- Updated dependencies [c7be878]
- Updated dependencies [363a51d]
- Updated dependencies [32a93df]
- Updated dependencies [10f72b3]
- Updated dependencies [98f68ea]
- Updated dependencies [046076f]
  - @culmen/tokens@0.4.0

## 0.3.0

### Minor Changes

- ac3fe8c: ApprovalRequest says whether an action can be undone with `undo`, and offers a way to send the agent back with `onRevise`. **Behavior change:** a high-risk request now calls `onApprove` on the second press. The first press asks the person to check the details, and a double click or a held Enter does not count as the second. The request goes back to the first press when focus leaves the button or the request changes.
- 67dd47a: CommandPalette opens and closes with no animation, because people use it many times a day.
- 807fa8e: Add `activity-log.css`.
- 73cbe0a: Add `agent-status.css`.
- d439afa: `alert.css` lays a leading status icon out in a column beside the title and description, in the variant's title color, and imports `icon.css`.
- d671f5c: Add `attachments.css`: compact file chips that wrap onto more lines, cut long names short, show upload progress along the bottom edge and mark a failed upload with a red border as well as its reason in words. It imports the FileIcon, IconButton and LiveRegion stylesheets.
- 512b48b: Add `branch.css`, for the version switcher of a message.
- cc587d7: Button styles `data-danger` in every variant, spaces a `culmen-button__icon` before or after the label, and hides icons with the label while loading.
- a315ae1: Calendar keeps its previous and next buttons square and mirrors their chevrons in right-to-left text.
- a8cd8fe: Add `checkpoint.css`.
- 72e6b71: CommandPalette draws a search icon beside the input and lines up commands with and without an icon.
- acb3ab5: `message-actions.css` and `code-block.css` import `icon-button.css`, so their actions draw as square icon buttons.
- cea1ae4: `data-table.css` styles a toolbar, group rows and a bar of actions for selected rows.
- 2adfc15: Add `date-range-picker.css`, which builds on `date-picker.css` and adds the separator between the two inputs.
- d4cc0a2: Add `description-list.css`.
- 1330b20: Dialog styles `culmen-dialog__dismiss` in its top corner and keeps the title clear of it. `dialog.css` now imports `icon-button.css`.
- c010bf2: Add `diff-view.css`.
- 0bbb13c: Add `error-summary.css`.
- 872e417: Add `file-changes.css`.
- 4c272a8: Add `file-icon.css`.
- d4db883: FileUpload sizes and colors its upload icon.
- 6c64522: Add `file-upload.css`.
- 2f3fcfe: Add `filter-bar.css`.
- ed14fd9: `icon-button.css` now imports `tooltip.css`.
- 57a1dcd: Add `link-list.css`.
- dfb096f: Menu draws an item's icon muted, danger colored on a destructive item, and lines up the labels of items without one.
- 9d99563: Add `meter.css`.
- c4626a1: Add `password-field.css`.
- 93fe402: `prompt-editor.css` styles PromptEditor's inline completion, the ghost text after the caret: the `completion` box that clips them to the field and the `completion-text` in the muted text color, `GrayText` in forced colors.
- 28915e5: `prompt-editor.css` lays out PromptEditor's `suggestions` on their own row above the field and brings in `suggestions.css`.
- dce60b0: Add `prompt-editor.css`. It builds on `prompt-input.css`, so both prompts share their frame, actions, send and stop button, attachments and error line, and adds the editable field, token chips, and the option menu. Pending tokens show a dashed border and an ellipsis and unresolved ones a dashed border and a question mark, so their state never rests on color alone.
- 408bb5e: `prompt-input.css` imports `attachments.css` and styles the `culmen-prompt-input__attachments` row and the `culmen-prompt-input__error` line. The `culmen-prompt-input__files`, `__file`, `__file-name` and `__remove` classes are gone.
- b5ccf28: PromptInput's menu classes are now `culmen-prompt-input__options`, `__option`, `__option-label` and `__option-detail`, in place of the `suggestion` names.
- 86ba254: `prompt-input.css` imports `icon-button.css` and drops its own styles for the send, stop and attach buttons, which now take the IconButton look.
- b3c72a8: `question.css` styles the Other option, its answer field, which shows only while Other is chosen, and the note field.
- 5242f18: Add `question.css`.
- 0f7be7f: Add `segmented-bar.css`.
- 14e8254: Add `shimmer.css`.
- 187e34e: Add `shortcut-list.css`.
- f340dee: Add `sparkline.css`.
- ff988d9: Add `split-view.css`.
- 67d6d3d: Stat spaces the trend icon of a change.
- 2256c38: Add `stat.css`.
- b51899a: `plan.css`, `tool-call.css` and `agent-status.css` style status icons in place of CSS-drawn dots and diamonds. The spinner stops when the person prefers reduced motion. `.culmen-agent-status__dot` is now `.culmen-agent-status__icon`, and the tool call has a `.culmen-tool-call__icon`.
- ed34ab1: Add `stepper.css`.
- 40db02f: Add `terminal-output.css`.
- becb6fe: Add `time-field.css`.
- 72716ad: `toast.css` styles a leading status icon in the type's color, spinning while loading unless the person prefers reduced motion, and imports `icon-button.css` and `icon.css`.
- 6b3426c: Outlined toggles in a ToggleGroup join into one control. Other toggles keep a gap.
- 4ed4efc: Add `tree.css`.
- fa4c5d5: LinkList takes `virtual`, which lets the browser skip layout and paint of rows out of view in a long list. The rows stay in the page for search and screen readers. `--culmen-link-list-row-size` sets the size a row is taken to have before it is first shown.
- 007c707: Spinner and Skeleton stay invisible for the first 300 ms, set by the new `--culmen-duration-loader-delay` token, so a short wait shows no flicker. `createLoading` in `@culmen/solid/loading` keeps a loader that has appeared on screen for at least 300 ms. The `culmen` skill says when to use it.
- 670220b: A source can carry a `quote`, the passage that supports the answer. Sources shows it under the link, and InlineCitation previews it on hover and keyboard focus when given the `source`. **Behavior change:** Sources starts open. Pass `defaultOpen={false}` to start it closed.

### Patch Changes

- 6a9bc9e: `a2ui-surface.css` imports `link.css`, for the link that stands in for media the app has not allowed.
- 7b55dcc: `a2ui-surface.css` imports `skeleton.css` and sizes the placeholder of a component that has not arrived.
- e376653: Dialog and AlertDialog open in the center of the viewport. With UI SDK's own styles on the page they opened in the top left corner.
- 129a013: LinkList rows keep their own height when the list is taller than its rows.
- 44f8470: The skill, `llms.txt`, the component pages and the package READMEs now say to put the `culmen` class on `<html>` and to wrap the app in `IconProvider`.
- Updated dependencies [007c707]
- Updated dependencies [44f8470]
- Updated dependencies [23aead8]
- Updated dependencies [f5769c7]
- Updated dependencies [cc587d7]
  - @culmen/tokens@0.3.0

## 0.2.0

### Minor Changes

- 9b1255b: Add Calendar: a grid of days that picks a date, several dates or a range, across one or more months. Its spec is `@culmen/core/specs/calendar`, its stylesheet `@culmen/css/calendar.css` (used with `button.css`), and `@culmen/solid/calendar` exports `Calendar`, with keyboard navigation, locales and date rules from UI SDK.
- f9818af: Add Carousel: slides shown a page at a time with native scrolling, Previous and Next, indicators as a tablist, the arrow keys, looping and rotation that stops on focus. The spec is `@culmen/core/specs/carousel`, the stylesheet `@culmen/css/carousel.css`, and the Solid component `@culmen/solid/carousel`, built on UI SDK carousel.
- 964dbe8: Add pie and donut charts: `kind="pie"` and `kind="donut"` on Chart draw one series as up to six slices, with a legend of categories, a tooltip on hover or with the arrow keys, and the data table.
- 6a82d96: Chart adds `kind="radar"`, a polygon per series over rings and labelled spokes, and `kind="radial"`, one ring per category on a track. Chart layouts gain `center`, `rings` and `spokes`, slices gain `track`, categories gain `y`, and `nearestCategory` takes an optional `y`.
- 5b3819c: Add Chart: bar, line and area charts, grouped or stacked, drawn as SVG with a legend, a tooltip that follows the pointer and the arrow keys, a live announcement and a data table. Geometry is framework-free in `@culmen/core/chart` on d3-scale and d3-shape; colors are the new `--culmen-color-chart-1` to `-6` tokens. The spec is `@culmen/core/specs/chart`, the stylesheet `@culmen/css/chart.css`, and the Solid component `@culmen/solid/chart`.
- 00cbb5f: Buttons and toggles reach a 44px touch target on touch screens without changing their size on screen. On a coarse pointer, an invisible hit area grows each one to at least `--culmen-size-target` (2.75rem), the new token, so small and compact controls are still easy to tap.
- 9341522: Add Combobox: a text input inside a Field that filters a list of options as the user types, built on UI SDK combobox, with a button that shows the whole list and a message when nothing matches. The spec is `@culmen/core/specs/combobox`, the stylesheet `@culmen/css/combobox.css` (used with `field.css`), and the Solid component `@culmen/solid/combobox`, with `items`, `value`, `defaultValue` and `onValueChange`.
- bd66785: Add CommandPalette: a modal search over the app's commands, built on UI SDK dialog and command. It opens with an optional keyboard `shortcut`, ranks commands as the user types, shows groups, separators, disabled commands and shortcut hints, opens pages of sub-commands, and closes after `onAction` runs. The spec is `@culmen/core/specs/command-palette`, the stylesheet `@culmen/css/command-palette.css`, and the Solid component `@culmen/solid/command-palette`, with `items`, `open`, `defaultOpen`, `onOpenChange` and `inline`.
- 0961f3b: Add `visually-hidden.css` and `live-region.css`.
- a38bdab: Style A2uiSurface icons, video, audio, modal triggers and multiple-choice groups.
- 29067d2: Style the A2uiSurface error message for multiple-choice groups.
- 60d2757: Add a2ui-surface.css, which lays out A2UI rows, columns, lists, text and images.
- 308a32f: Add `@culmen/css/accordion.css`, ruled sections with full-width triggers and a turning indicator, with disabled shown in GrayText in forced colors.
- c0961fd: Add `@culmen/css/alert.css`, neutral, accent, success, warning and danger callouts with a thick leading edge that stays visible in forced colors.
- 77f9700: Add `@culmen/css/app-shell.css`: the page frame with a skip link that appears on focus, a sticky header and the main area.
- 821f8cf: Add `@culmen/css/avatar.css`, a round picture in three sizes with initials on the accent subtle background, outlined in forced colors.
- 73de418: Add `@culmen/css/badge.css`, neutral, accent, success, warning and danger badges on subtle backgrounds, bordered so they stay outlined in forced colors.
- 8edf060: Add `@culmen/css/breadcrumb.css`, a wrapping trail with chevron or slash separators drawn in CSS, so they add no text for screen readers.
- 82aee2f: Add `@culmen/css/button-group.css`, which joins buttons or toggles side by side or stacked, sharing borders and rounding only the outer corners.
- d50ff20: Add `@culmen/css/card.css`, a bordered surface with a header, title, description, content and footer.
- 125bbf8: Add `@culmen/css/code-block.css`, a code figure with a language label, a copy button and a keyboard-scrollable body.
- 6f91039: Add `@culmen/css/collapsible.css`, a trigger with a turning indicator and a panel, with disabled shown in GrayText in forced colors.
- f3e56b2: A virtual Conversation lets the browser skip layout and paint of turns out of view with `content-visibility: auto`, sized by `--culmen-conversation-turn-size` until first shown.
- 8c19df7: Add `@culmen/css/conversation-window.css`, used with `conversation.css`.
- f85ce8a: Add `@culmen/css/empty.css`, a centered placeholder with an icon tile, title, muted description and actions.
- 554a02b: Color highlighted code tokens (`data-token`) in CodeBlock and Markdown code blocks with the theme's text colors.
- 9d432b8: Add `@culmen/css/inline-citation.css`, a small numbered link chip for citations inside an answer.
- d22f8a0: Add `@culmen/css/item.css`, a row of media, a truncating title with a muted description, and trailing actions, plain or outlined.
- c8757b1: Add `@culmen/css/kbd.css`, a keycap in the code font with a heavier bottom edge that stays visible in forced colors.
- 227a1d2: Add `stack.css`, `grid.css` and `container.css`.
- a9b97c5: Add `link.css` and `icon-button.css`.
- c0e2bcb: Add `@culmen/css/menubar.css`: a bordered row of menu triggers that highlight while their menu is open. Menus inside use `@culmen/css/menu.css`.
- d7dd3a9: Add `@culmen/css/message-actions.css`, a row of ghost buttons for copy, retry and rating, with a pressed look for the chosen rating.
- be3c904: Add `@culmen/css/navigation-menu.css`: top-level links and triggers with a turning chevron, a shared panel viewport, and panel links with descriptions in a grid.
- 67edde9: Add `@culmen/css/pagination.css`, page links with an outlined current page, previous, next, first and last steps with drawn chevrons, and an ellipsis for gaps.
- 0ed1082: Add `@culmen/css/plan.css`, a step list whose markers differ in shape for each status.
- 134e962: Add `@culmen/css/progress.css`, a labelled bar with its value, a sweeping indeterminate state that pulses under reduced motion, and an outlined Highlight bar in forced colors.
- 310e004: Style PromptInput attachments, the attach button, the model select and the suggestion list.
- 1750e98: Add `@culmen/css/resizable.css`: panels in a row or column with a hairline handle that has a 24 px target without taking space, and a grip shown on hover, focus and drag.
- 5a1fa27: Add `@culmen/css/scroll-area.css`: a viewport that fills its root with slim themed native scrollbars, and themed overlay scrollbars for scripted bindings.
- 8ab8a52: Add `@culmen/css/separator.css`, a one-pixel horizontal or vertical rule drawn as a border, so it stays visible in forced colors.
- 3e08d67: Add `@culmen/css/sidebar.css`: a sticky sidebar with sidebar, floating and inset variants on either side, collapsing off canvas or to icons, with groups, nested menus, badges, a rail and the inset main area.
- 783c163: Add `@culmen/css/skeleton.css`, a pulsing rectangle, circle or text-line placeholder that holds still under reduced motion and shows in GrayText in forced colors.
- c739e43: Add `@culmen/css/sources.css`, a collapsed, numbered list of the sources behind an answer.
- ed7985a: Add `@culmen/css/spinner.css`, a turning ring in three sizes with a visually hidden status label, slowed under reduced motion and drawn in CanvasText in forced colors.
- a5b545d: Add `@culmen/css/suggestions.css`, which lays out suggested prompts as wrapping or scrolling rows of outline buttons.
- a5ba2e8: Add `@culmen/css/table.css`, native tables with ruled rows, a compact density, selected rows, end-aligned numbers and a footer, with Highlight for selected rows in forced colors.
- 4ebdcc6: Add `text.css` and `heading.css`.
- 6416701: Add `@culmen/css/toggle-group.css`, which spaces toggles side by side or stacked, with `--culmen-toggle-group-gap`.
- 4ad7adb: Add `@culmen/css/toggle.css`, ghost and outline toggles in three sizes that fill with the accent subtle color when pressed, and with Highlight in forced colors.
- e3ec309: Add `@culmen/css/toolbar.css`: a bordered row or column of grouped controls with separators, a filled pressed state and toolbar links.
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
- 4b87424: Add enter and exit motion to overlays. New tokens name the motion by its job, with a faster exit than enter: `--culmen-duration-popup` (150ms) and `--culmen-duration-popup-exit` (120ms), `--culmen-duration-overlay` (200ms) and `--culmen-duration-overlay-exit` (150ms), and `--culmen-easing-exit`. Popover, Hover Card, Tooltip, Menu and the Select, Combobox and Date Picker lists fade and scale from their anchor. Dialog, Alert Dialog and Command Palette fade and scale with their backdrop, and Drawer slides in from its side. With reduced motion, overlays only fade.
- 42aa29b: Add RangeSlider: two native range inputs on one track that pick a start and an end that cannot pass each other, inside a fieldset with a legend, help text and an error. Pressing the track moves the nearer thumb. The range is shown beside the track with `Intl.NumberFormat#formatRange`, and each thumb's spoken value is formatted when `format` is set. The spec is `@culmen/core/specs/range-slider`, the stylesheet `@culmen/css/range-slider.css`, and the Solid component `@culmen/solid/range-slider`, with `min`, `max`, `step`, `value`, `defaultValue`, `onValueChange`, `name`, `startLabel` and `endLabel`.
- 48a46c4: Add Slider: a native range input inside a Field with a filled track and the value shown beside it, formatted with `Intl.NumberFormat` when `format` is set. The spec is `@culmen/core/specs/slider`, the stylesheet `@culmen/css/slider.css` (used with `field.css`), and the Solid component `@culmen/solid/slider`, with `min`, `max`, `step`, `value`, `defaultValue` and `onValueChange`. The Field conformance suite now checks `required` only for components that have it.
- b1fa727: Stack toasts: newer toasts sit in front of older ones, which peek out behind, and the stack expands into a list while the pointer or keyboard focus is in it. `Toaster` takes `expanded` to keep the list open. Plain HTML toasts still show as a list.

### Patch Changes

- 1c1be83: Each component stylesheet now imports the stylesheets of the components it renders, so `@culmen/css/date-picker.css` alone brings in Button, Calendar and Field. Twenty-eight stylesheets gain these imports.
- 7d71897: Suggestions, MessageActions, DataTable's empty row and ButtonGroup keep their own styles when `button.css` or `table.css` loads after them. Suggestions stay regular weight, a pressed Helpful button keeps its accent, the empty row keeps its padding, and grouped buttons keep square inner corners.
- af0e5e7: Narrow Pagination's ellipsis to 1.5rem, since it is not a target, so a full range fits on a phone.
- Updated dependencies [5b3819c]
- Updated dependencies [00cbb5f]
- Updated dependencies [4b87424]
  - @culmen/tokens@0.2.0

## 0.1.0

### Minor Changes

- 43cc431: Add AlertDialog: its spec as `@culmen/core/specs/alert-dialog`, its stylesheet as `@culmen/css/alert-dialog.css`, and `AlertDialog.Root`, `Trigger`, `Content`, `Title`, `Description`, `Actions` and `Close` in `@culmen/solid/alert-dialog`. It has the `alertdialog` role and does not close when the page behind it is pressed.
- 6d10110: Add Checkbox: a native checkbox with its label beside the box. The spec is `@culmen/core/specs/checkbox`, the stylesheet `@culmen/css/checkbox.css`, and the Solid component `@culmen/solid/checkbox`, with `checked`, `defaultChecked` and `onCheckedChange`.
- 99725cd: Add `@culmen/css/approval-request.css`, a consent card whose high-risk form uses the danger colors and a marker shape.
- 106cb8f: Publish the Button stylesheet as `@culmen/css/button.css`, usable with any framework or plain HTML.
- 09c9ac8: Add `@culmen/css/conversation.css`, a scrolling chat log with a jump-to-latest button.
- 608818d: Add `@culmen/css/markdown.css`, typography for rendered model output with a caret while it streams.
- 08c232e: Add `@culmen/css/message.css`, which styles a conversation turn from the person or the assistant, with a pulse while an empty reply streams.
- b3c980b: Add `@culmen/css/prompt-input.css`, a chat composer whose field grows with its text and whose send button turns into a stop button while a reply streams.
- 2daa62a: Add `@culmen/css/reasoning.css`, a quiet disclosure for a model's reasoning.
- c330da4: Add `@culmen/css/tabs.css`, horizontal and vertical tabs with a selection indicator that stays distinct in forced colors.
- 36142d7: Add `@culmen/css/tool-call.css`, a disclosure for one tool run with a distinct status shape for every state.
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

### Patch Changes

- Updated dependencies [e0685ed]
- Updated dependencies [f6d2e7a]
- Updated dependencies [d9d71e0]
- Updated dependencies [6e055db]
- Updated dependencies [fb0ea22]
- Updated dependencies [49e3809]
- Updated dependencies [406089e]
  - @culmen/tokens@0.1.0

# @culmen/core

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

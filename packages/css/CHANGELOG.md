# @culmen/css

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

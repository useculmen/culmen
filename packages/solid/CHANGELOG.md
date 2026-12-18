# @culmen/solid

## 0.1.0

### Minor Changes

- 43cc431: Add AlertDialog: its spec as `@culmen/core/specs/alert-dialog`, its stylesheet as `@culmen/css/alert-dialog.css`, and `AlertDialog.Root`, `Trigger`, `Content`, `Title`, `Description`, `Actions` and `Close` in `@culmen/solid/alert-dialog`. It has the `alertdialog` role and does not close when the page behind it is pressed.
- 6d10110: Add Checkbox: a native checkbox with its label beside the box. The spec is `@culmen/core/specs/checkbox`, the stylesheet `@culmen/css/checkbox.css`, and the Solid component `@culmen/solid/checkbox`, with `checked`, `defaultChecked` and `onCheckedChange`.
- 9c11fdf: Add Dialog: its spec as `@culmen/core/specs/dialog`, its stylesheet as `@culmen/css/dialog.css`, and `Dialog.Root`, `Trigger`, `Content`, `Title`, `Description`, `Actions` and `Close` in `@culmen/solid/dialog`, with behavior from UI SDK.
- 0e06ce9: Add Field: a visible label, help text and an error message tied to one form control. The spec is `@culmen/core/specs/field`, the stylesheet `@culmen/css/field.css`, and the Solid component `@culmen/solid/field`, which passes the control its id, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `required` and `disabled`.
- ed6dbd1: Add checkbox and radio items to Menu: `Menu.CheckboxItem`, `Menu.RadioGroup` and `Menu.RadioItem` in `@culmen/solid/menu`, which keep the menu open when chosen. `menu.css` draws a check or a dot before each checked item, in forced colors too.
- c057d14: Add Menu: its spec as `@culmen/core/specs/menu`, its stylesheet as `@culmen/css/menu.css`, and `Menu.Root`, `Trigger`, `Content`, `Item`, `Group`, `GroupLabel` and `Separator` in `@culmen/solid/menu`, with keyboard navigation and typeahead from UI SDK.
- 41f32a7: Add Popover: its spec as `@culmen/core/specs/popover`, its stylesheet as `@culmen/css/popover.css`, and `Popover.Root`, `Trigger`, `Content`, `Title`, `Description` and `Close` in `@culmen/solid/popover`, placed beside its trigger by UI SDK.
- 3748945: Add RadioGroup: one choice from a list of native radio buttons inside a labelled fieldset, stacked or in a row, with help text and an error message. The spec is `@culmen/core/specs/radio-group`, the stylesheet `@culmen/css/radio-group.css`, and the Solid component `@culmen/solid/radio-group`, with `items`, `value`, `defaultValue` and `onValueChange`.
- 248ed35: Add Select: choose one value from a popup list, inside a Field with its label, help text and error, in three sizes. The spec is `@culmen/core/specs/select`, the stylesheet `@culmen/css/select.css` (used with `field.css`), and the Solid component `@culmen/solid/select`, built on UI SDK select, with `items`, `value`, `defaultValue`, `onValueChange`, `placeholder` and `name`.
- 7a96254: Add ApprovalRequest, which asks to allow or deny an agent action without taking focus, and offers a standing permission only for low-risk requests.
- 27a467a: Publish Button, with its JSX source under the `solid` export condition, a hydratable compiled build for other bundlers, and type declarations.
- 67bbe33: Add Conversation, a log that follows new output while the reader is at the end and offers a jump back once they scroll away.
- e0da32f: Add Markdown, which renders model output as it streams and re-renders only the block still being written.
- 60b6c31: Add Message, one conversation turn that names its author for assistive technology and marks itself busy while it streams.
- daa7cf2: Add PromptInput, which sends on Enter, adds a line on Shift+Enter, respects input method composition and offers a stop button while a reply streams.
- 6e56fb7: Add Reasoning, collapsed by default, which says how long the reasoning took and is busy while it streams.
- 61c9b0e: Add Tabs as `Tabs.Root`, `Tabs.List`, `Tabs.Tab` and `Tabs.Panel`, built on UI SDK tabs.
- 5529f8f: Add ToolCall, which shows a tool run's state in text and in a live region, with its input and output in a native disclosure.
- 1316eba: Add Switch: a setting that turns on or off at once, rendered as a native checkbox with the switch role. The spec is `@culmen/core/specs/switch`, the stylesheet `@culmen/css/switch.css`, and the Solid component `@culmen/solid/switch`, with `checked`, `defaultChecked` and `onCheckedChange`.
- e340d5e: Add TextArea: a multi-line input inside a Field, in three sizes, that resizes vertically. The spec is `@culmen/core/specs/text-area`, the stylesheet `@culmen/css/text-area.css` (used with `field.css`), and the Solid component `@culmen/solid/text-area`, with `value`, `defaultValue` and `onValueChange`.
- 8d8dd86: Add TextField: a single-line input inside a Field, in three sizes. The spec is `@culmen/core/specs/text-field`, the stylesheet `@culmen/css/text-field.css` (used with `field.css`), and the Solid component `@culmen/solid/text-field`, with `value`, `defaultValue` and `onValueChange`.
- bc8ca09: Add Toast: its spec as `@culmen/core/specs/toast`, its stylesheet as `@culmen/css/toast.css`, and `Toaster`, `toast` and `createToaster` in `@culmen/solid/toast`, with queueing, timers and announcements from UI SDK.
- 3b7624a: Add Tooltip: its spec as `@culmen/core/specs/tooltip`, its stylesheet as `@culmen/css/tooltip.css`, and `Tooltip.Root`, `Trigger` and `Content` in `@culmen/solid/tooltip`, shown on hover and keyboard focus by UI SDK.

### Patch Changes

- Updated dependencies [43cc431]
- Updated dependencies [6d10110]
- Updated dependencies [bb4f5b6]
- Updated dependencies [b9a0b19]
- Updated dependencies [768fe95]
- Updated dependencies [cb55c80]
- Updated dependencies [5791565]
- Updated dependencies [df9f664]
- Updated dependencies [2e53cc3]
- Updated dependencies [545a50a]
- Updated dependencies [6f45bd0]
- Updated dependencies [99725cd]
- Updated dependencies [106cb8f]
- Updated dependencies [09c9ac8]
- Updated dependencies [608818d]
- Updated dependencies [08c232e]
- Updated dependencies [b3c980b]
- Updated dependencies [2daa62a]
- Updated dependencies [c330da4]
- Updated dependencies [36142d7]
- Updated dependencies [9c11fdf]
- Updated dependencies [0e06ce9]
- Updated dependencies [ed6dbd1]
- Updated dependencies [c057d14]
- Updated dependencies [41f32a7]
- Updated dependencies [3748945]
- Updated dependencies [248ed35]
- Updated dependencies [1316eba]
- Updated dependencies [e340d5e]
- Updated dependencies [8d8dd86]
- Updated dependencies [bc8ca09]
- Updated dependencies [3b7624a]
  - @culmen/core@0.1.0
  - @culmen/css@0.1.0

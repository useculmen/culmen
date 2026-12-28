import type { ComponentSpec } from "@culmen/core";

interface Entry {
  readonly slots?: readonly string[];
  readonly load: () => Promise<readonly [{ readonly default: ComponentSpec }, object]>;
}

export const culmenComponents: Readonly<Record<string, Entry>> = {
  Checkbox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/checkbox"), import("../checkbox/checkbox.tsx")]),
  },
  CheckboxGroup: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/checkbox-group"),
        import("../checkbox-group/checkbox-group.tsx"),
      ]),
  },
  Autocomplete: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/autocomplete"),
        import("../autocomplete/autocomplete.tsx"),
      ]),
  },
  Combobox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/combobox"), import("../combobox/combobox.tsx")]),
  },
  DatePicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-picker"),
        import("../date-picker/date-picker.tsx"),
      ]),
  },
  DateRangePicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-range-picker"),
        import("../date-range-picker/date-range-picker.tsx"),
      ]),
  },
  InlineEdit: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/inline-edit"),
        import("../inline-edit/inline-edit.tsx"),
      ]),
  },
  InputGroup: {
    slots: ["start", "end"],
    load: () =>
      Promise.all([
        import("@culmen/core/specs/input-group"),
        import("../input-group/input-group.tsx"),
      ]),
  },
  Listbox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/listbox"), import("../listbox/listbox.tsx")]),
  },
  NativeSelect: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/native-select"),
        import("../native-select/native-select.tsx"),
      ]),
  },
  NumberField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/number-field"),
        import("../number-field/number-field.tsx"),
      ]),
  },
  OtpField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/otp-field"), import("../otp-field/otp-field.tsx")]),
  },
  PasswordField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/password-field"),
        import("../password-field/password-field.tsx"),
      ]),
  },
  RadioGroup: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/radio-group"),
        import("../radio-group/radio-group.tsx"),
      ]),
  },
  RangeSlider: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/range-slider"),
        import("../range-slider/range-slider.tsx"),
      ]),
  },
  Rating: {
    load: () => Promise.all([import("@culmen/core/specs/rating"), import("../rating/rating.tsx")]),
  },
  TagsInput: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/tags-input"),
        import("../tags-input/tags-input.tsx"),
      ]),
  },
  ColorPicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/color-picker"),
        import("../color-picker/color-picker.tsx"),
      ]),
  },
  SegmentedControl: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/segmented-control"),
        import("../segmented-control/segmented-control.tsx"),
      ]),
  },
  Select: {
    load: () => Promise.all([import("@culmen/core/specs/select"), import("../select/select.tsx")]),
  },
  Slider: {
    load: () => Promise.all([import("@culmen/core/specs/slider"), import("../slider/slider.tsx")]),
  },
  Switch: {
    load: () => Promise.all([import("@culmen/core/specs/switch"), import("../switch/switch.tsx")]),
  },
  CodeField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/code-field"),
        import("../code-field/code-field.tsx"),
      ]),
  },
  TextArea: {
    load: () =>
      Promise.all([import("@culmen/core/specs/text-area"), import("../text-area/text-area.tsx")]),
  },
  TextField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/text-field"),
        import("../text-field/text-field.tsx"),
      ]),
  },
  PeriodPicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/period-picker"),
        import("../period-picker/period-picker.tsx"),
      ]),
  },
  DateTimeField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-time-field"),
        import("../date-time-field/date-time-field.tsx"),
      ]),
  },
  RepeatField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/repeat-field"),
        import("../repeat-field/repeat-field.tsx"),
      ]),
  },
  TimeField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/time-field"),
        import("../time-field/time-field.tsx"),
      ]),
  },
  Alert: {
    slots: ["actions"],
    load: () => Promise.all([import("@culmen/core/specs/alert"), import("../alert/alert.tsx")]),
  },
  Avatar: {
    load: () => Promise.all([import("@culmen/core/specs/avatar"), import("../avatar/avatar.tsx")]),
  },
  AiLabel: {
    load: () =>
      Promise.all([import("@culmen/core/specs/ai-label"), import("../ai-label/ai-label.tsx")]),
  },
  Badge: {
    load: () => Promise.all([import("@culmen/core/specs/badge"), import("../badge/badge.tsx")]),
  },
  Card: {
    slots: ["children", "footer"],
    load: () => Promise.all([import("@culmen/core/specs/card"), import("../card/card.tsx")]),
  },
  Grid: {
    slots: ["children"],
    load: () => Promise.all([import("@culmen/core/specs/grid"), import("../grid/grid.tsx")]),
  },
  Heading: {
    load: () =>
      Promise.all([import("@culmen/core/specs/heading"), import("../heading/heading.tsx")]),
  },
  Link: {
    load: () => Promise.all([import("@culmen/core/specs/link"), import("../link/link.tsx")]),
  },
  Markdown: {
    load: () =>
      Promise.all([import("@culmen/core/specs/markdown"), import("../markdown/markdown.tsx")]),
  },
  AudioClip: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/audio-clip"),
        import("../audio-clip/audio-clip.tsx"),
      ]),
  },
  Message: {
    slots: ["avatar", "children"],
    load: () =>
      Promise.all([import("@culmen/core/specs/message"), import("../message/message.tsx")]),
  },
  Conversation: {
    slots: ["children"],
    load: () =>
      Promise.all([
        import("@culmen/core/specs/conversation"),
        import("../conversation/conversation.tsx"),
      ]),
  },
  Attachments: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/attachments"),
        import("../attachments/attachments.tsx"),
      ]),
  },
  TypingIndicator: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/typing-indicator"),
        import("../typing-indicator/typing-indicator.tsx"),
      ]),
  },
  MediaViewer: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/media-viewer"),
        import("../media-viewer/media-viewer.tsx"),
      ]),
  },
  FlowWalkthrough: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/flow-walkthrough"),
        import("../flow-walkthrough/flow-walkthrough.tsx"),
      ]),
  },
  LinkPreview: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/link-preview"),
        import("../link-preview/link-preview.tsx"),
      ]),
  },
  Separator: {
    load: () =>
      Promise.all([import("@culmen/core/specs/separator"), import("../separator/separator.tsx")]),
  },
  Stack: {
    slots: ["children"],
    load: () => Promise.all([import("@culmen/core/specs/stack"), import("../stack/stack.tsx")]),
  },
  Tabs: {
    slots: ["items/*/content"],
    load: () => Promise.all([import("@culmen/core/specs/tabs"), import("../tabs/tabs.tsx")]),
  },
  Text: {
    load: () => Promise.all([import("@culmen/core/specs/text"), import("../text/text.tsx")]),
  },
  Time: {
    load: () => Promise.all([import("@culmen/core/specs/time"), import("../time/time.tsx")]),
  },
  Timeline: {
    load: () =>
      Promise.all([import("@culmen/core/specs/timeline"), import("../timeline/timeline.tsx")]),
  },
  Chart: {
    load: () => Promise.all([import("@culmen/core/specs/chart"), import("../chart/chart.tsx")]),
  },
  Treemap: {
    load: () =>
      Promise.all([import("@culmen/core/specs/treemap"), import("../treemap/treemap.tsx")]),
  },
  Sankey: {
    load: () => Promise.all([import("@culmen/core/specs/sankey"), import("../sankey/sankey.tsx")]),
  },
  DataTable: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/data-table"),
        import("../data-table/data-table.tsx"),
      ]),
  },
  QrCode: {
    load: () =>
      Promise.all([import("@culmen/core/specs/qr-code"), import("../qr-code/qr-code.tsx")]),
  },
  Sparkline: {
    load: () =>
      Promise.all([import("@culmen/core/specs/sparkline"), import("../sparkline/sparkline.tsx")]),
  },
  Stat: {
    load: () => Promise.all([import("@culmen/core/specs/stat"), import("../stat/stat.tsx")]),
  },
  Table: {
    load: () => Promise.all([import("@culmen/core/specs/table"), import("../table/table.tsx")]),
  },
  Button: {
    load: () => Promise.all([import("@culmen/core/specs/button"), import("../button/button.tsx")]),
  },
  ButtonLink: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/button-link"),
        import("../button-link/button-link.tsx"),
      ]),
  },
  IconButton: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/icon-button"),
        import("../icon-button/icon-button.tsx"),
      ]),
  },
  Toggle: {
    load: () => Promise.all([import("@culmen/core/specs/toggle"), import("../toggle/toggle.tsx")]),
  },
  ToggleGroup: {
    slots: ["children"],
    load: () =>
      Promise.all([
        import("@culmen/core/specs/toggle-group"),
        import("../toggle-group/toggle-group.tsx"),
      ]),
  },
  RequestInbox: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/request-inbox"),
        import("../request-inbox/request-inbox.tsx"),
      ]),
  },
  RunTimeline: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/run-timeline"),
        import("../run-timeline/run-timeline.tsx"),
      ]),
  },
  OrgChart: {
    load: () =>
      Promise.all([import("@culmen/core/specs/org-chart"), import("../org-chart/org-chart.tsx")]),
  },
  RunTree: {
    load: () =>
      Promise.all([import("@culmen/core/specs/run-tree"), import("../run-tree/run-tree.tsx")]),
  },
  UsageBudget: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/usage-budget"),
        import("../usage-budget/usage-budget.tsx"),
      ]),
  },
  Accordion: {
    slots: ["items/*/content"],
    load: () =>
      Promise.all([import("@culmen/core/specs/accordion"), import("../accordion/accordion.tsx")]),
  },
  Checklist: {
    load: () =>
      Promise.all([import("@culmen/core/specs/checklist"), import("../checklist/checklist.tsx")]),
  },
  DescriptionList: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/description-list"),
        import("../description-list/description-list.tsx"),
      ]),
  },
  Empty: {
    slots: ["media", "actions"],
    load: () => Promise.all([import("@culmen/core/specs/empty"), import("../empty/empty.tsx")]),
  },
  Item: {
    slots: ["media", "actions"],
    load: () => Promise.all([import("@culmen/core/specs/item"), import("../item/item.tsx")]),
  },
  Meter: {
    load: () => Promise.all([import("@culmen/core/specs/meter"), import("../meter/meter.tsx")]),
  },
  Progress: {
    load: () =>
      Promise.all([import("@culmen/core/specs/progress"), import("../progress/progress.tsx")]),
  },
  Stepper: {
    load: () =>
      Promise.all([import("@culmen/core/specs/stepper"), import("../stepper/stepper.tsx")]),
  },
  DiffView: {
    load: () =>
      Promise.all([import("@culmen/core/specs/diff-view"), import("../diff-view/diff-view.tsx")]),
  },
  CopyButton: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/copy-button"),
        import("../copy-button/copy-button.tsx"),
      ]),
  },
  CodeBlock: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/code-block"),
        import("../code-block/code-block.tsx"),
      ]),
  },
  TerminalOutput: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/terminal-output"),
        import("../terminal-output/terminal-output.tsx"),
      ]),
  },
  LogViewer: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/log-viewer"),
        import("../log-viewer/log-viewer.tsx"),
      ]),
  },
  ArtifactPanel: {
    slots: ["children"],
    load: () =>
      Promise.all([
        import("@culmen/core/specs/artifact-panel"),
        import("../artifact-panel/artifact-panel.tsx"),
      ]),
  },
  Highlight: {
    load: () =>
      Promise.all([import("@culmen/core/specs/highlight"), import("../highlight/highlight.tsx")]),
  },
  AvatarGroup: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/avatar-group"),
        import("../avatar-group/avatar-group.tsx"),
      ]),
  },
  Heatmap: {
    load: () =>
      Promise.all([import("@culmen/core/specs/heatmap"), import("../heatmap/heatmap.tsx")]),
  },
  Funnel: {
    load: () => Promise.all([import("@culmen/core/specs/funnel"), import("../funnel/funnel.tsx")]),
  },
};

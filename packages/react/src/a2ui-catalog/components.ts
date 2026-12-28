import type { ComponentSpec } from "@culmen/core";

interface Entry {
  readonly slots?: readonly string[];
  readonly load: () => Promise<readonly [{ readonly default: ComponentSpec }, object]>;
}

export const culmenComponents: Readonly<Record<string, Entry>> = {
  Checkbox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/checkbox"), import("../checkbox/index.ts")]),
  },
  CheckboxGroup: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/checkbox-group"),
        import("../checkbox-group/index.ts"),
      ]),
  },
  Autocomplete: {
    load: () =>
      Promise.all([import("@culmen/core/specs/autocomplete"), import("../autocomplete/index.ts")]),
  },
  Combobox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/combobox"), import("../combobox/index.ts")]),
  },
  DatePicker: {
    load: () =>
      Promise.all([import("@culmen/core/specs/date-picker"), import("../date-picker/index.ts")]),
  },
  DateRangePicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-range-picker"),
        import("../date-range-picker/index.ts"),
      ]),
  },
  InlineEdit: {
    load: () =>
      Promise.all([import("@culmen/core/specs/inline-edit"), import("../inline-edit/index.ts")]),
  },
  InputGroup: {
    slots: ["start", "end"],
    load: () =>
      Promise.all([import("@culmen/core/specs/input-group"), import("../input-group/index.ts")]),
  },
  Listbox: {
    load: () => Promise.all([import("@culmen/core/specs/listbox"), import("../listbox/index.ts")]),
  },
  NativeSelect: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/native-select"),
        import("../native-select/index.ts"),
      ]),
  },
  NumberField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/number-field"), import("../number-field/index.ts")]),
  },
  OtpField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/otp-field"), import("../otp-field/index.ts")]),
  },
  PasswordField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/password-field"),
        import("../password-field/index.ts"),
      ]),
  },
  RadioGroup: {
    load: () =>
      Promise.all([import("@culmen/core/specs/radio-group"), import("../radio-group/index.ts")]),
  },
  RangeSlider: {
    load: () =>
      Promise.all([import("@culmen/core/specs/range-slider"), import("../range-slider/index.ts")]),
  },
  Rating: {
    load: () => Promise.all([import("@culmen/core/specs/rating"), import("../rating/index.ts")]),
  },
  TagsInput: {
    load: () =>
      Promise.all([import("@culmen/core/specs/tags-input"), import("../tags-input/index.ts")]),
  },
  ColorPicker: {
    load: () =>
      Promise.all([import("@culmen/core/specs/color-picker"), import("../color-picker/index.ts")]),
  },
  SegmentedControl: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/segmented-control"),
        import("../segmented-control/index.ts"),
      ]),
  },
  Select: {
    load: () => Promise.all([import("@culmen/core/specs/select"), import("../select/index.ts")]),
  },
  Slider: {
    load: () => Promise.all([import("@culmen/core/specs/slider"), import("../slider/index.ts")]),
  },
  Switch: {
    load: () => Promise.all([import("@culmen/core/specs/switch"), import("../switch/index.ts")]),
  },
  CodeField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/code-field"), import("../code-field/index.ts")]),
  },
  TextArea: {
    load: () =>
      Promise.all([import("@culmen/core/specs/text-area"), import("../text-area/index.ts")]),
  },
  TextField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/text-field"), import("../text-field/index.ts")]),
  },
  PeriodPicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/period-picker"),
        import("../period-picker/index.ts"),
      ]),
  },
  DateTimeField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-time-field"),
        import("../date-time-field/index.ts"),
      ]),
  },
  RepeatField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/repeat-field"), import("../repeat-field/index.ts")]),
  },
  TimeField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/time-field"), import("../time-field/index.ts")]),
  },
  Alert: {
    slots: ["actions"],
    load: () => Promise.all([import("@culmen/core/specs/alert"), import("../alert/index.ts")]),
  },
  Avatar: {
    load: () => Promise.all([import("@culmen/core/specs/avatar"), import("../avatar/index.ts")]),
  },
  AiLabel: {
    load: () =>
      Promise.all([import("@culmen/core/specs/ai-label"), import("../ai-label/index.ts")]),
  },
  Badge: {
    load: () => Promise.all([import("@culmen/core/specs/badge"), import("../badge/index.ts")]),
  },
  Card: {
    slots: ["children", "footer"],
    load: () => Promise.all([import("@culmen/core/specs/card"), import("../card/index.ts")]),
  },
  Grid: {
    slots: ["children"],
    load: () => Promise.all([import("@culmen/core/specs/grid"), import("../grid/index.ts")]),
  },
  Heading: {
    load: () => Promise.all([import("@culmen/core/specs/heading"), import("../heading/index.ts")]),
  },
  Link: {
    load: () => Promise.all([import("@culmen/core/specs/link"), import("../link/index.ts")]),
  },
  Markdown: {
    load: () =>
      Promise.all([import("@culmen/core/specs/markdown"), import("../markdown/index.ts")]),
  },
  AudioClip: {
    load: () =>
      Promise.all([import("@culmen/core/specs/audio-clip"), import("../audio-clip/index.ts")]),
  },
  Message: {
    slots: ["avatar", "children"],
    load: () => Promise.all([import("@culmen/core/specs/message"), import("../message/index.ts")]),
  },
  Conversation: {
    slots: ["children"],
    load: () =>
      Promise.all([import("@culmen/core/specs/conversation"), import("../conversation/index.ts")]),
  },
  Attachments: {
    load: () =>
      Promise.all([import("@culmen/core/specs/attachments"), import("../attachments/index.ts")]),
  },
  TypingIndicator: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/typing-indicator"),
        import("../typing-indicator/index.ts"),
      ]),
  },
  MediaViewer: {
    load: () =>
      Promise.all([import("@culmen/core/specs/media-viewer"), import("../media-viewer/index.ts")]),
  },
  FlowWalkthrough: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/flow-walkthrough"),
        import("../flow-walkthrough/index.ts"),
      ]),
  },
  LinkPreview: {
    load: () =>
      Promise.all([import("@culmen/core/specs/link-preview"), import("../link-preview/index.ts")]),
  },
  Separator: {
    load: () =>
      Promise.all([import("@culmen/core/specs/separator"), import("../separator/index.ts")]),
  },
  Stack: {
    slots: ["children"],
    load: () => Promise.all([import("@culmen/core/specs/stack"), import("../stack/index.ts")]),
  },
  Tabs: {
    slots: ["items/*/content"],
    load: () => Promise.all([import("@culmen/core/specs/tabs"), import("../tabs/index.ts")]),
  },
  Text: {
    load: () => Promise.all([import("@culmen/core/specs/text"), import("../text/index.ts")]),
  },
  Time: {
    load: () => Promise.all([import("@culmen/core/specs/time"), import("../time/index.ts")]),
  },
  Timeline: {
    load: () =>
      Promise.all([import("@culmen/core/specs/timeline"), import("../timeline/index.ts")]),
  },
  Chart: {
    load: () => Promise.all([import("@culmen/core/specs/chart"), import("../chart/index.ts")]),
  },
  Treemap: {
    load: () => Promise.all([import("@culmen/core/specs/treemap"), import("../treemap/index.ts")]),
  },
  Sankey: {
    load: () => Promise.all([import("@culmen/core/specs/sankey"), import("../sankey/index.ts")]),
  },
  DataTable: {
    load: () =>
      Promise.all([import("@culmen/core/specs/data-table"), import("../data-table/index.ts")]),
  },
  QrCode: {
    load: () => Promise.all([import("@culmen/core/specs/qr-code"), import("../qr-code/index.ts")]),
  },
  Sparkline: {
    load: () =>
      Promise.all([import("@culmen/core/specs/sparkline"), import("../sparkline/index.ts")]),
  },
  Stat: {
    load: () => Promise.all([import("@culmen/core/specs/stat"), import("../stat/index.ts")]),
  },
  Table: {
    load: () => Promise.all([import("@culmen/core/specs/table"), import("../table/index.ts")]),
  },
  Button: {
    load: () => Promise.all([import("@culmen/core/specs/button"), import("../button/index.ts")]),
  },
  ButtonLink: {
    load: () =>
      Promise.all([import("@culmen/core/specs/button-link"), import("../button-link/index.ts")]),
  },
  IconButton: {
    load: () =>
      Promise.all([import("@culmen/core/specs/icon-button"), import("../icon-button/index.ts")]),
  },
  Toggle: {
    load: () => Promise.all([import("@culmen/core/specs/toggle"), import("../toggle/index.ts")]),
  },
  ToggleGroup: {
    slots: ["children"],
    load: () =>
      Promise.all([import("@culmen/core/specs/toggle-group"), import("../toggle-group/index.ts")]),
  },
  RequestInbox: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/request-inbox"),
        import("../request-inbox/index.ts"),
      ]),
  },
  RunTimeline: {
    load: () =>
      Promise.all([import("@culmen/core/specs/run-timeline"), import("../run-timeline/index.ts")]),
  },
  OrgChart: {
    load: () =>
      Promise.all([import("@culmen/core/specs/org-chart"), import("../org-chart/index.ts")]),
  },
  RunTree: {
    load: () =>
      Promise.all([import("@culmen/core/specs/run-tree"), import("../run-tree/index.ts")]),
  },
  UsageBudget: {
    load: () =>
      Promise.all([import("@culmen/core/specs/usage-budget"), import("../usage-budget/index.ts")]),
  },
  Accordion: {
    slots: ["items/*/content"],
    load: () =>
      Promise.all([import("@culmen/core/specs/accordion"), import("../accordion/index.ts")]),
  },
  Checklist: {
    load: () =>
      Promise.all([import("@culmen/core/specs/checklist"), import("../checklist/index.ts")]),
  },
  DescriptionList: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/description-list"),
        import("../description-list/index.ts"),
      ]),
  },
  Empty: {
    slots: ["media", "actions"],
    load: () => Promise.all([import("@culmen/core/specs/empty"), import("../empty/index.ts")]),
  },
  Item: {
    slots: ["media", "actions"],
    load: () => Promise.all([import("@culmen/core/specs/item"), import("../item/index.ts")]),
  },
  Meter: {
    load: () => Promise.all([import("@culmen/core/specs/meter"), import("../meter/index.ts")]),
  },
  Progress: {
    load: () =>
      Promise.all([import("@culmen/core/specs/progress"), import("../progress/index.ts")]),
  },
  Stepper: {
    load: () => Promise.all([import("@culmen/core/specs/stepper"), import("../stepper/index.ts")]),
  },
  DiffView: {
    load: () =>
      Promise.all([import("@culmen/core/specs/diff-view"), import("../diff-view/index.ts")]),
  },
  CopyButton: {
    load: () =>
      Promise.all([import("@culmen/core/specs/copy-button"), import("../copy-button/index.ts")]),
  },
  CodeBlock: {
    load: () =>
      Promise.all([import("@culmen/core/specs/code-block"), import("../code-block/index.ts")]),
  },
  TerminalOutput: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/terminal-output"),
        import("../terminal-output/index.ts"),
      ]),
  },
  LogViewer: {
    load: () =>
      Promise.all([import("@culmen/core/specs/log-viewer"), import("../log-viewer/index.ts")]),
  },
  ArtifactPanel: {
    slots: ["children"],
    load: () =>
      Promise.all([
        import("@culmen/core/specs/artifact-panel"),
        import("../artifact-panel/index.ts"),
      ]),
  },
  Highlight: {
    load: () =>
      Promise.all([import("@culmen/core/specs/highlight"), import("../highlight/index.ts")]),
  },
  AvatarGroup: {
    load: () =>
      Promise.all([import("@culmen/core/specs/avatar-group"), import("../avatar-group/index.ts")]),
  },
  Heatmap: {
    load: () => Promise.all([import("@culmen/core/specs/heatmap"), import("../heatmap/index.ts")]),
  },
  Funnel: {
    load: () => Promise.all([import("@culmen/core/specs/funnel"), import("../funnel/index.ts")]),
  },
};

import type { BlockSpec } from "./index.ts";

export default {
  name: "Workflow builder",
  summary:
    "A workflow that people build from steps on a canvas: the chosen step's settings stand beside it, a test run shows its progress on every step, and publishing points out the steps that are not set up.",
  components: [
    "app-shell",
    "badge",
    "button",
    "card",
    "flow-canvas",
    "heading",
    "live-region",
    "native-select",
    "stack",
    "text",
    "text-area",
    "text-field",
  ],
} as const satisfies BlockSpec;

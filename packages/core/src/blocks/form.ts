import type { BlockSpec } from "./index.ts";

export default {
  name: "Multi-step form",
  summary:
    "A request split into steps, with dates, file upload, an error summary for invalid fields and a review step.",
  components: [
    "button",
    "card",
    "date-range-picker",
    "description-list",
    "error-summary",
    "file-icon",
    "file-upload",
    "native-select",
    "stepper",
    "text-area",
    "text-field",
  ],
} as const satisfies BlockSpec;

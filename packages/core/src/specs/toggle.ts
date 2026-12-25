import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Toggle",
  category: "actions",
  status: "beta",
  since: "0.2",
  summary: "A button that stays pressed or unpressed, such as bold in a toolbar.",
  parts: {
    root: { element: "button" },
  },
  props: {
    variant: { type: ["ghost", "outline"], default: "ghost" },
    size: { type: ["sm", "md", "lg"], default: "md" },
    disabled: { type: "boolean", default: false },
  },
  data: {
    children: { type: "content", required: true, holds: "The label, which stays the same" },
    value: { type: "string", holds: "What the toggle stands for inside a ToggleGroup" },
  },
  state: {
    pressed: { type: 'boolean | "mixed"', holds: "Whether the toggle is pressed" },
  },
  actions: {
    setPressed: {
      summary: "Presses or releases the toggle",
      inputs: { pressed: { type: "boolean", required: true, holds: "Whether it is pressed" } },
      effect: "change",
    },
  },
  markup: {
    html: '<button class="culmen-toggle" type="button" aria-pressed="false"></button>',
    slots: { children: ".culmen-toggle" },
    attributes: {
      variant: "data-variant",
      size: "data-size",
      disabled: ["disabled", "data-disabled"],
    },
  },
  dataAttributes: ["data-variant", "data-size", "data-pressed", "data-disabled"],
  cssVars: ["--culmen-toggle-height", "--culmen-toggle-pressed-bg", "--culmen-toggle-pressed-fg"],
  keyboard: { Space: "press or release", Enter: "press or release" },
  a11y: { role: "button", wcag: ["1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["pressed button", "toggle button"],
  useWhen: [
    "Turning a formatting or view option on and off, such as bold or a grid view",
    "An on and off choice that takes effect at once inside a toolbar",
  ],
  doNotUseWhen: [
    "A setting in a form or a preferences page: use Switch or Checkbox",
    "A one-off action: use Button",
    "One choice from a set: use ToggleGroup",
  ],
});

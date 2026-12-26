import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ToggleGroup",
  category: "actions",
  status: "beta",
  since: "0.2",
  summary:
    "Toggles that share one value, with one tab stop and arrow keys between them, such as text alignment or bold, italic and underline.",
  parts: {
    root: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  data: {
    "aria-label": { type: "string", required: true, holds: "The name of the group" },
    children: { type: "components", required: true, holds: "Toggles, each with its own value" },
    multiple: { type: "boolean", holds: "Whether several toggles can be pressed at once" },
  },
  state: {
    value: { type: "string[]", holds: "The values of the pressed toggles" },
  },
  actions: {
    setValue: {
      summary: "Replaces the pressed toggles",
      inputs: {
        value: {
          type: "list",
          of: "string",
          single: true,
          required: true,
          holds: "The values of the toggles to press",
        },
      },
      effect: "change",
    },
    toggle: {
      summary: "Presses or releases one toggle",
      inputs: { value: { type: "string", required: true, holds: "The value of the toggle" } },
      effect: "change",
    },
  },
  markup: {
    html: '<div class="culmen-toggle-group" role="group" aria-label="Text alignment"><button class="culmen-toggle" type="button" tabindex="0" aria-pressed="true" data-pressed data-variant="outline" data-size="md">Start</button><button class="culmen-toggle" type="button" tabindex="-1" aria-pressed="false" data-variant="outline" data-size="md">Center</button><button class="culmen-toggle" type="button" tabindex="-1" aria-pressed="false" aria-disabled="true" data-disabled data-variant="outline" data-size="md">End</button></div>',
    slots: {},
    attributes: {
      orientation: ["data-orientation", { name: "data-orientation", on: ".culmen-toggle" }],
    },
  },
  dataAttributes: ["data-orientation", "data-pressed", "data-disabled"],
  cssVars: ["--culmen-toggle-group-gap"],
  keyboard: {
    ArrowRight: "next toggle when horizontal",
    ArrowLeft: "previous toggle when horizontal",
    ArrowDown: "next toggle when vertical",
    ArrowUp: "previous toggle when vertical",
    Home: "first toggle",
    End: "last toggle",
    Space: "press or release the focused toggle",
    Enter: "press or release the focused toggle",
  },
  a11y: { role: "group", wcag: ["1.3.1", "2.1.1", "2.4.3", "4.1.2"] },
  searchWords: ["button toggle", "toggle buttons"],
  useWhen: [
    "One choice from a small set that takes effect at once, such as text alignment",
    "Several on and off options that belong together, such as bold, italic and underline",
  ],
  doNotUseWhen: [
    "Switching between views: use SegmentedControl",
    "One choice in a form that is submitted later: use RadioGroup",
    "A single on and off option: use Toggle",
    "Actions that do not stay pressed: use ButtonGroup",
  ],
});

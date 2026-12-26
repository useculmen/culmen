import { checkedAction } from "../action-data.ts";
import { nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Switch",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary: "Turns one setting on or off at once, with its label beside the track.",
  parts: {
    root: { element: "label" },
    input: { element: "input" },
    label: { element: "span" },
  },
  props: {
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...nameData,
    children: { type: "content", required: true, holds: "The visible label beside the control" },
  },
  state: {
    checked: { type: "boolean", holds: "Whether the switch is on" },
  },
  actions: checkedAction,
  markup: {
    html: '<label class="culmen-switch"><input class="culmen-switch__input" type="checkbox" role="switch" aria-invalid="false"><span class="culmen-switch__label"></span></label>',
    slots: { children: ".culmen-switch__label" },
    attributes: {
      required: { on: "input", name: "required" },
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-switch-width",
    "--culmen-switch-height",
    "--culmen-switch-on-bg",
    "--culmen-switch-on-border",
  ],
  keyboard: { Space: "toggle" },
  a11y: {
    role: "switch",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["on off", "toggle switch"],
  useWhen: ["The user turns a setting on or off and the change takes effect at once"],
  doNotUseWhen: [
    "The choice is submitted later with a form: use Checkbox",
    "The user picks one of several options: use RadioGroup",
  ],
});

import { checkedAction } from "../action-data.ts";
import { nameData } from "../field-data.ts";
import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Checkbox",
  category: "forms",
  status: "beta",
  summary: "Turns one option on or off, with its label beside the box.",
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
    checked: { type: "boolean", holds: "Whether the checkbox is checked" },
  },
  actions: checkedAction,
  markup: {
    html: '<label class="culmen-checkbox"><input class="culmen-checkbox__input" type="checkbox"><span class="culmen-checkbox__label"></span></label>',
    slots: { children: ".culmen-checkbox__label" },
    attributes: {
      required: { on: "input", name: "required" },
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-disabled", "data-invalid"],
  cssVars: ["--culmen-checkbox-size", "--culmen-checkbox-border", "--culmen-checkbox-checked-bg"],
  keyboard: { Space: "toggle" },
  a11y: {
    role: "checkbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"],
  },
  useWhen: [
    "The user turns one independent option on or off, often submitted with a form",
    "The user picks any number of options from a short list",
  ],
  doNotUseWhen: [
    "The user picks exactly one option from a list: use RadioGroup",
    "The change takes effect immediately, like a setting: use Switch",
  ],
});

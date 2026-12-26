import { checkedAction } from "../action-data.ts";
import { nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Checkbox",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary: "Turns one option on or off, with its label beside the box.",
  behavior: [
    "With card, the checkbox is drawn as a box that is one target. A description under the label is read out after it.",
    "An error under the label says what is wrong, such as terms that a person must accept. Set invalid with it. It is read out after the label and the description.",
    "Scripted bindings take indeterminate, which shows a dash and reads as mixed. Use it for a checkbox that turns a list on or off while only part of the list is on. It stays until the app changes it.",
    "Agents cannot change a checkbox while it is mixed, because undoing that would lose which options were on. They set the options one by one.",
  ],
  parts: {
    root: { element: "label" },
    input: { element: "input" },
    label: { element: "span" },
    description: { element: "span" },
    error: { element: "span" },
  },
  props: {
    card: { type: "boolean", default: false },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...nameData,
    children: { type: "content", required: true, holds: "The visible label beside the control" },
    description: { type: "content", holds: "A line of explanation under the label" },
    error: { type: "content", holds: "What is wrong and how to fix it, shown while invalid" },
  },
  state: {
    checked: { type: "boolean", holds: "Whether the checkbox is checked" },
  },
  actions: checkedAction,
  other: {
    indeterminate:
      "Shows a dash for partly checked, such as when some of a group are; a press does not clear it, the app does",
  },
  markup: {
    html: '<label class="culmen-checkbox"><input class="culmen-checkbox__input" type="checkbox" aria-invalid="false"><span class="culmen-checkbox__label"></span></label>',
    slots: { children: ".culmen-checkbox__label" },
    attributes: {
      card: "data-card",
      required: { on: "input", name: "required" },
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-card", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-checkbox-size",
    "--culmen-checkbox-border",
    "--culmen-checkbox-checked-bg",
    "--culmen-checkbox-checked-border",
  ],
  keyboard: { Space: "toggle" },
  a11y: {
    role: "checkbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["tick box"],
  useWhen: ["The user turns one independent option on or off, often submitted with a form"],
  doNotUseWhen: [
    "The user picks any number of options from a short list: use CheckboxGroup",
    "The user picks exactly one option from a list: use RadioGroup",
    "The change takes effect immediately, like a setting: use Switch",
  ],
});

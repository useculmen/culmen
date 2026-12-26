import { textAction } from "../action-data.ts";
import { fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "InputGroup",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "A text input inside a Field with content joined to its start or end, such as a unit, a prefix, an icon or a button.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    group: { element: "div" },
    start: { element: "span" },
    input: { element: "input" },
    end: { element: "span" },
    description: { element: "p" },
    error: { element: "p" },
    addon: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    ...placeholderData,
    start: { type: "component", holds: "A unit, icon or button before the input" },
    end: { type: "component", holds: "A unit, icon or button after the input" },
  },
  state: {
    value: { type: "string", holds: "The text in the field" },
  },
  actions: textAction,
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-input-group"><span class="culmen-input-group__addon" id="start" data-position="start"></span><input class="culmen-input-group__input" id="input" aria-labelledby="label" aria-describedby="start end description error"><span class="culmen-input-group__addon" id="end" data-position="end"></span></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      start: '.culmen-input-group__addon[data-position="start"]',
      end: '.culmen-input-group__addon[data-position="end"]',
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-input-group", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid", "data-position"],
  cssVars: [
    "--culmen-input-group-bg",
    "--culmen-input-group-border",
    "--culmen-input-group-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {},
  a11y: {
    role: "textbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["input addon", "prefix", "suffix", "input with icon"],
  useWhen: [
    "The input needs fixed text or a control beside it, such as https://, a currency, a search icon or a copy button",
  ],
  doNotUseWhen: [
    "A plain text input: use TextField",
    "A number with step buttons: use NumberField",
  ],
});

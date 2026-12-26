import { textAction } from "../action-data.ts";
import { fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "TextField",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary: "A single-line text input inside a Field, with its label, help text and error.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    input: { element: "input" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...placeholderData },
  state: {
    value: { type: "string", holds: "The text in the field" },
  },
  actions: textAction,
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><input class="culmen-text-field" id="input" aria-labelledby="label" aria-describedby="description error"><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: "input", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-text-field-bg",
    "--culmen-text-field-border",
    "--culmen-text-field-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {},
  a11y: {
    role: "textbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: [
    "phone number",
    "text input",
    "input",
    "text box",
    "email field",
    "search box",
    "search field",
  ],
  useWhen: [
    "The user enters a short single line of text, such as a name, email address or search term",
  ],
  doNotUseWhen: [
    "Entering several lines of text: use TextArea",
    "Choosing from a fixed list of options: use Select",
    "Using placeholder text as the only label",
  ],
});

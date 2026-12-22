import { textAction } from "../action-data.ts";
import { fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "TextArea",
  category: "forms",
  status: "beta",
  summary: "A multi-line text input inside a Field, with its label, help text and error.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    input: { element: "textarea" },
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
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><textarea class="culmen-text-area" id="input" aria-labelledby="label" aria-describedby="description error"></textarea><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: "textarea", name: "data-size" },
      required: ["data-required", { on: "textarea", name: "required" }],
      disabled: ["data-disabled", { on: "textarea", name: "disabled" }],
      invalid: ["data-invalid", { on: "textarea", name: "aria-invalid" }],
    },
    forward: "textarea",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-text-area-bg",
    "--culmen-text-area-border",
    "--culmen-text-area-min-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Enter: "insert a line break",
    "Ctrl+Enter / Cmd+Enter": "submit the form, when submitShortcut is mod+enter",
  },
  a11y: {
    role: "textbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  useWhen: [
    "The user enters text that may run to several lines, such as a comment or a description",
  ],
  doNotUseWhen: [
    "Entering one short line: use TextField",
    "Writing a prompt for a model: use PromptInput",
    "Using placeholder text as the only label",
  ],
});

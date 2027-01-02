import { textAction } from "../action-data.ts";
import { fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "TextArea",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary: "A multi-line text input inside a Field, with its label, help text and error.",
  behavior: [
    "With grow, the field is as tall as its text, up to --culmen-text-area-max-height. Browsers without field-sizing keep the fixed height, and the person can drag it taller.",
    "Scripted bindings take characterLimit and show how many characters are left. The person can type past the limit, sees how many are too many, and cannot submit the form until the text fits. Characters count as the maxlength attribute counts them. An agent can write past the limit too, and the person sees it.",
    "Ctrl or Command and Enter press the submit button of the form the field is in. Set submitShortcut to null where a form should not go out by reflex, such as a payment.",
    "The count belongs to the field's description. It is announced after a pause in typing, once a fifth of the limit or less is left.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    input: { element: "textarea" },
    count: { element: "p" },
    status: { element: "p" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
    grow: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    ...placeholderData,
    characterLimit: { type: "number", holds: "The most characters the text may have" },
  },
  state: {
    value: { type: "string", holds: "The text in the field" },
  },
  actions: textAction,
  other: {
    submitShortcut:
      'The keys that submit the form the field is in, "mod+enter" by default, which is Command and Enter on Apple devices and Ctrl and Enter elsewhere; null for none',
  },
  spoken: {
    "Few characters are left, or there are too many": {
      says: { holds: "How many characters are left or over" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><textarea class="culmen-text-area" id="input" aria-labelledby="label" aria-describedby="count description error"></textarea><p class="culmen-text-area__count" id="count"></p><p class="culmen-text-area__status" role="status"></p><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      count: ".culmen-text-area__count",
      status: ".culmen-text-area__status",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: "textarea", name: "data-size" },
      required: ["data-required", { on: "textarea", name: "required" }],
      disabled: ["data-disabled", { on: "textarea", name: "disabled" }],
      invalid: ["data-invalid", { on: "textarea", name: "aria-invalid" }],
      grow: { on: "textarea", name: "data-grow" },
    },
    forward: "textarea",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid", "data-grow"],
  cssVars: [
    "--culmen-text-area-bg",
    "--culmen-text-area-border",
    "--culmen-text-area-min-height",
    "--culmen-text-area-max-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Enter: "insert a line break",
    "Ctrl+Enter / Cmd+Enter":
      "submit the form as its submit button does, unless submitShortcut is null; nothing outside a form",
  },
  a11y: {
    role: "textbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["textarea", "multiline input", "long text"],
  useWhen: [
    "The user enters text that may run to several lines, such as a comment or a description",
  ],
  doNotUseWhen: [
    "Entering one short line: use TextField",
    "Writing a prompt for an agent: use PromptInput",
    "Using placeholder text as the only label",
  ],
});

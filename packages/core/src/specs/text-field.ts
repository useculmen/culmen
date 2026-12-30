import { textAction } from "../action-data.ts";
import { fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "TextField",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary: "A single-line text input inside a Field, with its label, help text and error.",
  behavior: [
    "With `groups` the field shows a long number in groups with a space between them, such as an IBAN or a card number. `groups={4}` makes every group four long. `groups={[4, 6, 5]}` uses each size once and then repeats the last.",
    "The value, `onValueChange` and the submitted form carry no spaces. The text is grouped while a person types at its end and again when they press Enter or leave the field. An edit in the middle keeps the caret where it is, and undo works. No key is refused. The grouping loads when the field appears, and a number typed before that is read then. The text runs from left to right, also on a page that does not.",
    'With `groups`, `maxlength` counts the value without its spaces, while `pattern` is checked against the text with them. For a shortest length use `pattern`, because browsers do not check `minlength` on text that the field has grouped. Use `inputmode="numeric"` for a number and not `type="number"`, which cannot hold a space. The app checks whether a card number or an IBAN is right.',
  ],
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
  data: {
    ...fieldData,
    ...nameData,
    ...placeholderData,
    groups: { type: "number", holds: "How many characters to show between two spaces" },
  },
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
    "text input",
    "input",
    "text box",
    "email field",
    "search box",
    "search field",
    "IBAN",
    "card number",
    "credit card",
    "account number",
    "input mask",
    "masked input",
    "search input",
    "search bar",
  ],
  useWhen: [
    "The user enters a short single line of text, such as a name, email address or search term",
    "The user enters a long number that is easier to check in groups, such as an IBAN or a card number: set groups",
  ],
  doNotUseWhen: [
    "Entering a phone number: use PhoneField",
    "Entering several lines of text: use TextArea",
    "Choosing from a fixed list of options: use Select",
    "Using placeholder text as the only label",
  ],
});

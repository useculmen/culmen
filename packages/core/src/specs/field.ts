import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Field",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary:
    "Gives one form control a visible label, help text and an error message, tied to the control by id.",
  behavior: [
    "A field built on Field, such as TextField, keeps the id and the aria-describedby that the app gives it: the label points to that id, and the app's own text is read after the help text and the error.",
    "Field itself takes the two in control, because its other attributes go to the root.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "input" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  other: {
    control:
      "The id and aria-describedby that an app sets on the control. Field keeps them and adds its own description and error",
    label: "The visible label that names the control",
    description: "Help text under the control, read with it",
    error:
      "The message under the control, read with it; set invalid too to mark the control as wrong",
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="control"></label><input id="control" aria-labelledby="label" aria-describedby="description error"><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      required: ["data-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
  },
  dataAttributes: ["data-required", "data-disabled", "data-invalid"],
  cssVars: ["--culmen-field-gap", "--culmen-field-error-fg"],
  keyboard: {},
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "2.5.3", "3.3.1", "3.3.2", "4.1.2"] },
  searchWords: ["error message", "form field", "form label", "form group", "help text"],
  useWhen: [
    "A form control needs a visible label, help text or an error message",
    "Wrapping a control that has no field of its own, such as a third-party input",
  ],
  doNotUseWhen: [
    "Entering text: use TextField, which already renders a Field",
    "Labelling a checkbox: use Checkbox, which carries its own label",
    "Using placeholder text as the only label",
  ],
});

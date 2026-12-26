import { numberAction } from "../action-data.ts";
import { fieldData, nameData, rangeData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "NumberField",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "A number input inside a Field, with buttons and keys that step the value, formatting for the locale and limits.",
  behavior: [
    "When the person presses Enter or leaves the field, a number outside min and max becomes the nearest limit, and one between two steps becomes the nearest step. onValueChange reports it with the reason input-commit, so an app can say that the number changed. Put the limits in description, so nobody has to find them.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    group: { element: "div" },
    decrement: { element: "button" },
    input: { element: "input" },
    increment: { element: "button" },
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
    ...rangeData,
    largeStep: { type: "number", holds: "The distance Page Up and Page Down move" },
  },
  state: {
    value: { type: "number | null", holds: "The number, or null when the field is empty" },
  },
  actions: {
    ...numberAction,
    increment: { summary: "Raises the number by one step", inputs: {}, effect: "change" },
    decrement: { summary: "Lowers the number by one step", inputs: {}, effect: "change" },
  },
  other: {
    format: "Intl.NumberFormat options for how the value is written, such as a currency",
    locale: "The locale that writes the number, such as de-DE; default LocaleProvider's",
    decrementLabel: 'The name of the button that lowers the value; default "Decrease"',
    incrementLabel: 'The name of the button that raises the value; default "Increase"',
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-number-field"><div class="culmen-number-field__group" role="group"><button class="culmen-number-field__decrement" type="button" aria-label="Decrease" aria-controls="input"></button><input class="culmen-number-field__input" type="text" id="input" aria-labelledby="label" aria-describedby="description error"><button class="culmen-number-field__increment" type="button" aria-label="Increase" aria-controls="input"></button></div></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-number-field", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: [
        "data-disabled",
        { on: "input", name: "disabled" },
        { on: ".culmen-number-field__decrement", name: "disabled" },
        { on: ".culmen-number-field__decrement", name: "aria-disabled" },
        { on: ".culmen-number-field__increment", name: "disabled" },
        { on: ".culmen-number-field__increment", name: "aria-disabled" },
      ],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-number-field-bg",
    "--culmen-number-field-border",
    "--culmen-number-field-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    ArrowUp: "step up",
    ArrowDown: "step down",
    PageUp: "step up by the large step",
    PageDown: "step down by the large step",
    "Shift+ArrowUp": "step up by the large step",
    "Shift+ArrowDown": "step down by the large step",
    Enter: "commit the typed number",
  },
  a11y: {
    role: "textbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["number input", "stepper input", "quantity", "spinbutton"],
  useWhen: [
    "The user enters a quantity or amount that steps naturally, such as seats, a price or a percentage",
  ],
  doNotUseWhen: [
    "The number is an identifier, such as a phone, card or postal code: use TextField",
    "The value is picked roughly from a range: use Slider",
  ],
});

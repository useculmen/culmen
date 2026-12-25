import { clearAction, textAction } from "../action-data.ts";
import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const slots =
  '<div class="culmen-otp-field__group" aria-hidden="true"><div class="culmen-otp-field__slot" aria-hidden="true"></div><div class="culmen-otp-field__slot" aria-hidden="true"></div><div class="culmen-otp-field__slot" aria-hidden="true"></div></div>';

export default defineSpec({
  name: "OtpField",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "A one-time code input inside a Field, drawn as one box per character, that takes typing, paste and the platform's code autofill.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    group: { element: "div" },
    slot: { element: "div" },
    separator: { element: "div" },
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
    length: { type: "number", holds: "How many characters the code has, 32 at most. 6 by default" },
    groupSize: { type: "number", holds: "How many characters each group has. 3 by default" },
  },
  state: {
    value: { type: "string", holds: "The code entered so far" },
  },
  actions: { ...textAction, ...clearAction },
  other: {
    onComplete: "Runs with the code when a change fills every box",
  },
  markup: {
    html: `<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-otp-field">${slots}<div class="culmen-otp-field__separator" aria-hidden="true"></div>${slots}<input type="text" id="input" aria-labelledby="label" aria-describedby="description error" maxlength="6" minlength="6" inputmode="numeric" autocomplete="one-time-code"></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>`,
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-otp-field", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: [
    "data-size",
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-filled",
    "data-active",
    "data-fake-caret",
  ],
  cssVars: [
    "--culmen-otp-field-slot-size",
    "--culmen-otp-field-bg",
    "--culmen-otp-field-border",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    ArrowLeft: "move to the previous character",
    ArrowRight: "move to the next character",
    Backspace: "delete the character before the caret",
  },
  a11y: {
    role: "textbox",
    wcag: ["1.3.1", "1.3.5", "1.4.3", "1.4.11", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["verification code", "pin input", "one time code", "2fa"],
  useWhen: ["The user enters a short verification code sent by text, email or an authenticator"],
  doNotUseWhen: [
    "A password or a long secret: use TextField with type password",
    "A number with a meaning, such as an amount: use NumberField",
  ],
});

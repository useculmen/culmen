import { clearAction, textAction } from "../action-data.ts";
import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const toggleIcon = (state: string) =>
  `<svg class="culmen-icon culmen-password-field__icon" data-icon="${state}" data-size="md" aria-hidden="true"><use href="#${state}"></use></svg>`;

export default defineSpec({
  name: "PasswordField",
  category: "forms",
  status: "beta",
  since: "0.3",
  summary:
    "A password input inside a Field, with a button that shows and hides what was typed. It hides the password again when the form is sent.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    input: { element: "input" },
    toggle: { element: "button" },
    icon: { element: "svg" },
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
    autocomplete: {
      type: "option",
      options: ["current-password", "new-password"],
      holds: "Whether the person types a password they have or chooses a new one",
    },
    toggleLabel: { type: "string", holds: "The accessible name of the button that shows it" },
  },
  state: {
    value: { type: "string", holds: "The password in the field" },
    visible: { type: "boolean", holds: "Whether the password is shown as plain text" },
  },
  actions: {
    ...textAction,
    ...clearAction,
    setVisible: {
      summary: "Shows or hides the password on the screen. The agent never sees it",
      inputs: {
        visible: { type: "boolean", required: true, holds: "Whether the password is shown" },
      },
      effect: "read",
    },
    toggleVisible: {
      summary: "Shows the password when it is hidden, and hides it when it is shown",
      inputs: {},
      effect: "read",
    },
  },
  other: {
    form: "The id of the form the field belongs to, when it is outside it",
    readonly: "Whether the value can be read and copied but not changed",
    autoComplete: 'What the browser may fill in, "current-password" by default',
    readOnly: "Whether the value can be read and copied but not changed",
  },
  markup: {
    html: `<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-password-field"><input class="culmen-password-field__input" type="password" id="input" aria-labelledby="label" aria-describedby="description error"><button class="culmen-password-field__toggle" type="button" aria-label="Show password" aria-pressed="false" aria-controls="input">${toggleIcon("visible")}${toggleIcon("hidden")}</button></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>`,
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-password-field", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: [
        "data-disabled",
        { on: "input", name: "disabled" },
        { on: "button", name: "disabled" },
      ],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-password-field-bg",
    "--culmen-password-field-border",
    "--culmen-password-field-height",
    "--culmen-password-field-padding",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Tab: "from the input to the button that shows the password",
    Space: "on the button, show or hide the password",
    Enter: "on the button, show or hide the password",
  },
  a11y: {
    role: "textbox",
    wcag: [
      "1.3.1",
      "1.3.5",
      "1.4.3",
      "1.4.11",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "3.3.8",
      "4.1.2",
    ],
  },
  searchWords: ["password input"],
  useWhen: [
    "Signing in: keep autocomplete at current-password, so a password manager can fill it",
    "Signing up or changing a password: set autocomplete to new-password and put the rules in the description",
  ],
  doNotUseWhen: [
    "Asking for the password a second time to catch typing mistakes: let the person show it instead",
    "A one-time code sent by text or email: use a text field with autocomplete one-time-code",
    "Text that is not secret: use TextField",
  ],
});

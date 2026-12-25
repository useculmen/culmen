import { checkedAction } from "../action-data.ts";
import { describedChoicesData, fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const checkbox = (value: string, label: string, disabled = false) =>
  `<label class="culmen-checkbox"${disabled ? " data-disabled" : ""}><input class="culmen-checkbox__input" type="checkbox" name="channel" value="${value}"${disabled ? " disabled" : ""} aria-invalid="false"><span class="culmen-checkbox__label">${label}</span></label>`;

export default defineSpec({
  name: "CheckboxGroup",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "Picks any number of options from a short list of native checkboxes, with a group label, help text and an error message.",
  behavior: [
    "With card, each option is drawn as a box that is one target, for options that need a line of explanation.",
    "With required, scripted bindings ask for at least one option: the boxes are required until one is on.",
    "A form sends one entry under the group's name for each option that is on.",
    "Agents turn each option on or off by its label.",
  ],
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    items: { element: "div" },
    error: { element: "p" },
  },
  props: {
    orientation: { type: ["vertical", "horizontal"], default: "vertical" },
    card: { type: "boolean", default: false },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...describedChoicesData },
  state: {
    value: { type: "string[]", holds: "The values of the options that are on" },
  },
  actions: checkedAction,
  markup: {
    html: `<fieldset class="culmen-checkbox-group" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-checkbox-group__label" id="label"></legend><p class="culmen-checkbox-group__description" id="description"></p><div class="culmen-checkbox-group__items">${checkbox("email", "Email")}${checkbox("sms", "Text message")}${checkbox("phone", "Phone", true)}</div><p class="culmen-checkbox-group__error" id="error"></p></fieldset>`,
    slots: {
      label: ".culmen-checkbox-group__label",
      description: ".culmen-checkbox-group__description",
      error: ".culmen-checkbox-group__error",
    },
    attributes: {
      orientation: "data-orientation",
      card: ["data-card", { on: ".culmen-checkbox", name: "data-card" }],
      required: ["data-required", { on: "input", name: "required" }],
      disabled: [
        "data-disabled",
        "disabled",
        { on: ".culmen-checkbox", name: "data-disabled" },
        { on: "input", name: "disabled" },
      ],
      invalid: [
        "data-invalid",
        { on: ".culmen-checkbox", name: "data-invalid" },
        { on: "input", name: "aria-invalid" },
      ],
    },
    forward: "input",
  },
  dataAttributes: [
    "data-orientation",
    "data-card",
    "data-required",
    "data-disabled",
    "data-invalid",
  ],
  cssVars: ["--culmen-checkbox-group-gap"],
  keyboard: { Tab: "move to the next checkbox", Space: "toggle the focused checkbox" },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["list with checkboxes", "multi select", "checklist"],
  useWhen: [
    "The user picks any number of options from a short list, and seeing every option helps",
  ],
  doNotUseWhen: [
    "The user picks exactly one option: use RadioGroup",
    "There is one option on its own: use Checkbox",
    "The list is long or needs a search: use Combobox with multiple",
    "Each option takes effect at once, like a setting: use Switch",
  ],
});

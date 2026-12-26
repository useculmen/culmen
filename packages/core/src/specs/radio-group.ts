import { choiceAction } from "../action-data.ts";
import { describedChoicesData, fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const radio = (value: string, label: string, disabled = false) =>
  `<label class="culmen-radio-group__item"${disabled ? " data-disabled" : ""}><input class="culmen-radio-group__input" type="radio" name="plan" value="${value}"${disabled ? " disabled" : ""} aria-invalid="false"><span class="culmen-radio-group__text">${label}</span></label>`;

export default defineSpec({
  name: "RadioGroup",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary:
    "Picks exactly one option from a short list of native radio buttons, with a group label, help text and an error message.",
  behavior: [
    "With card, each option is drawn as a box that is one target, for options that need a line of explanation. Cards sit side by side with the horizontal orientation, and stack when there is no room.",
    "An option's description is read out after its name.",
  ],
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    items: { element: "div" },
    item: { element: "label" },
    input: { element: "input" },
    error: { element: "p" },
    text: { element: "span" },
    itemDescription: { element: "span" },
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
    value: { type: "string | null", holds: "The value of the selected radio" },
  },
  actions: choiceAction,
  markup: {
    html: `<fieldset class="culmen-radio-group" role="radiogroup" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-radio-group__label" id="label"></legend><p class="culmen-radio-group__description" id="description"></p><div class="culmen-radio-group__items">${radio("free", "Free")}${radio("pro", "Pro")}${radio("enterprise", "Enterprise", true)}</div><p class="culmen-radio-group__error" id="error"></p></fieldset>`,
    slots: {
      label: ".culmen-radio-group__label",
      description: ".culmen-radio-group__description",
      error: ".culmen-radio-group__error",
    },
    attributes: {
      orientation: ["data-orientation", "aria-orientation"],
      card: "data-card",
      required: ["data-required", "aria-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", "disabled"],
      invalid: ["data-invalid", "aria-invalid"],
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
  cssVars: [
    "--culmen-radio-group-gap",
    "--culmen-radio-size",
    "--culmen-radio-border",
    "--culmen-radio-checked-bg",
    "--culmen-radio-checked-border",
  ],
  keyboard: {
    Tab: "move into the group, to the checked radio or the first one",
    ArrowDown: "check the next radio",
    ArrowRight: "check the next radio",
    ArrowUp: "check the previous radio",
    ArrowLeft: "check the previous radio",
    Space: "check the focused radio",
  },
  a11y: {
    role: "radiogroup",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["radio buttons", "single choice"],
  useWhen: [
    "The user picks exactly one option from a short list, and seeing every option helps",
    "The options need a line of explanation, such as plans: set card",
  ],
  doNotUseWhen: [
    "The list is long or space is tight: use Select",
    "The user picks any number of options: use CheckboxGroup",
    "One setting turns on or off at once: use Switch",
  ],
});

import { textAction } from "../action-data.ts";
import { fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "TagsInput",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "A text input inside a Field that turns what the person types into removable tags, for values with no fixed list, such as keywords or email addresses.",
  behavior: [
    "Enter, a comma and leaving the field add the text as a tag. Pasted text is split at commas, tabs and line breaks.",
    "Text that repeats a tag, in upper or lower case, is not added again.",
    "The app can refuse a change with details.cancel(), and the text then stays in the field.",
    "A form sends one entry under the field's name for each tag.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    chip: { element: "span" },
    chipLabel: { element: "span" },
    chipRemove: { element: "button" },
    input: { element: "input" },
    status: { element: "span" },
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
    max: { type: "number", holds: "The most tags the field takes" },
  },
  state: { value: { type: "string[]", holds: "The tags, in order" } },
  actions: textAction,
  spoken: {
    "A tag is added, removed or refused": {
      says: { holds: "What happened to the tag" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-combobox culmen-tags-input" data-multiple><input class="culmen-combobox__input" type="text" id="input" autocomplete="off" enterkeyhint="enter" aria-labelledby="label" aria-describedby="description error"><span class="culmen-tags-input__status" role="status"></span></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-tags-input", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-size", "data-multiple", "data-required", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-combobox-bg",
    "--culmen-combobox-border",
    "--culmen-combobox-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Enter: "add the text as a tag, or remove the focused tag",
    ",": "add the text as a tag",
    Backspace: "remove the last tag when the text is empty, or the focused tag",
    Delete: "remove the focused tag",
    ArrowLeft: "move from the start of the text to the tags",
    ArrowRight: "move to the next tag, or back to the text",
  },
  a11y: {
    role: "textbox",
    wcag: [
      "1.3.1",
      "1.4.3",
      "1.4.11",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["chip input", "token input", "tag field"],
  useWhen: ["The person enters several short values of their own, such as keywords or addresses"],
  doNotUseWhen: [
    "The values come from a list, or new ones are saved to it: use Combobox with multiple",
    "There is one value: use TextField",
    "The values are long or have several parts: use a list of forms",
  ],
});

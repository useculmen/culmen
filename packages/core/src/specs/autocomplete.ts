import { searchableTextActions } from "../action-data.ts";
import { fieldData, nameData, placeholderData, searchableChoicesData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const { required: _, ...items } = searchableChoicesData.items;

export default defineSpec({
  name: "Autocomplete",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "A text input inside a Field that suggests as the person types and accepts any text, such as a job title or a street.",
  behavior: [
    "The text is the value. Picking a suggestion fills in its label.",
    "The suggestions can sit under group headings or come from a server search, and the part that matches is marked.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    input: { element: "input" },
    content: { element: "div" },
    item: { element: "div" },
    text: { element: "span" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    empty: { element: "div" },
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
    items: { ...items, holds: "The suggestions, in order. A string is its own label" },
    empty: { type: "content", holds: "Shown when no suggestion matches the typed text" },
  },
  state: {
    value: { type: "string", holds: "The text in the field" },
  },
  actions: searchableTextActions,
  other: {
    search:
      "Finds the suggestions for what is typed, in place of items, once typing pauses; the signal aborts when newer text is typed",
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><input class="culmen-text-field culmen-autocomplete" role="combobox" id="input" aria-labelledby="label" aria-describedby="description error" aria-autocomplete="list" aria-expanded="false"><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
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
  dataAttributes: [
    "data-size",
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-highlighted",
  ],
  cssVars: [
    "--culmen-text-field-bg",
    "--culmen-text-field-border",
    "--culmen-text-field-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    ArrowDown: "open the suggestions, or highlight the next one",
    ArrowUp: "open the suggestions, or highlight the previous one",
    Enter: "fill in the highlighted suggestion, or submit the form when none is highlighted",
    Escape: "close the suggestions and keep the text",
  },
  a11y: {
    role: "combobox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["typeahead", "autosuggest"],
  useWhen: [
    "Any text is allowed and suggestions save typing, such as a job title, a street or a search term",
  ],
  doNotUseWhen: [
    "The value must be one of the options: use Combobox or Select",
    "There is nothing useful to suggest: use TextField",
    "Running commands from anywhere in the app: use CommandPalette",
  ],
});

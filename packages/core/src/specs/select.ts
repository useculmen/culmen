import { searchableChoiceActions } from "../action-data.ts";
import { fieldData, nameData, placeholderData, searchableChoicesData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Select",
  category: "forms",
  status: "beta",
  since: "0.1",
  summary:
    "Chooses one value from a popup list, or several with multiple, inside a Field with its label, help text and error. The options can sit under group headings, the list can hold a search field, and a button can clear the choice.",
  behavior: [
    "On a small touch screen the options open as a sheet from the bottom edge.",
    "The search field of `searchable` finds a name with letters left out from three letters, and puts an exact match or one at the start first.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    trigger: { element: "button" },
    value: { element: "span" },
    content: { element: "div" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    item: { element: "div" },
    search: { element: "input" },
    empty: { element: "div" },
    control: { element: "div" },
    clear: { element: "button" },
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
    ...searchableChoicesData,
    multiple: { type: "boolean", holds: "Whether several choices can be picked" },
    searchable: { type: "boolean", holds: "Whether the list starts with a search field" },
    clearable: { type: "boolean", holds: "Whether a button clears the choice" },
  },
  state: {
    value: {
      type: "string | string[] | null",
      holds: "The value of the selected item, or a list of values with multiple",
    },
  },
  actions: searchableChoiceActions,
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="trigger"></label><button class="culmen-select" type="button" role="combobox" id="trigger" aria-labelledby="label" aria-describedby="description error" aria-haspopup="listbox" aria-expanded="false" data-placeholder><span class="culmen-select__value" id="value" data-placeholder></span></button><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: "button", name: "data-size" },
      required: ["data-required", { on: "button", name: "aria-required" }],
      disabled: ["data-disabled", { on: "button", name: "disabled" }],
      invalid: ["data-invalid", { on: "button", name: "aria-invalid" }],
    },
    forward: "button",
  },
  dataAttributes: [
    "data-size",
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-placeholder",
    "data-open",
    "data-highlighted",
    "data-selected",
  ],
  cssVars: [
    "--culmen-select-bg",
    "--culmen-select-border",
    "--culmen-select-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Enter: "open the list, or choose the highlighted option",
    Space: "open the list, or choose the highlighted option",
    ArrowDown: "open the list, or highlight the next option",
    ArrowUp: "highlight the previous option",
    Home: "highlight the first option",
    End: "highlight the last option",
    Escape: "close the list without choosing",
    "Printable characters": "highlight the next option that starts with the typed text",
  },
  a11y: {
    role: "combobox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["dropdown", "dropdown list", "picker", "multi select"],
  useWhen: [
    "The user chooses one value from a list of about five to fifteen known options",
    "The user chooses several values and a summary such as a count is enough: set multiple",
  ],
  doNotUseWhen: [
    "Two to four options that should stay visible: use RadioGroup",
    "Typing to search a remote list, or showing each of several choices as a chip: use Combobox",
    "Running a command rather than choosing a value: use Menu",
  ],
});

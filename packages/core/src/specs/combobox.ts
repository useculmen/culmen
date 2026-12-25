import { searchableChoiceActions } from "../action-data.ts";
import { fieldData, nameData, placeholderData, searchableChoicesData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Combobox",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "A text input inside a Field that filters a list of options as the user types and picks one, or several shown as removable chips. The options can sit under group headings or come from a server search, and the user can create a missing one.",
  behavior: [
    "Without `search`, typing finds a label or keyword that holds the text, and from three letters also a label with letters left out, such as “nrway” for Norway. An exact match comes first, then one at the start, and equal matches keep the order of `items`.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    input: { element: "input" },
    trigger: { element: "button" },
    content: { element: "div" },
    item: { element: "div" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    create: { element: "div" },
    empty: { element: "div" },
    chip: { element: "div" },
    chipLabel: { element: "span" },
    chipRemove: { element: "button" },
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
    items: {
      ...searchableChoicesData.items,
      holds:
        "The choices, in order. A string stands for both value and label. With a server search, the choices shown before typing, which must include the selected ones so that they have a label",
    },
    multiple: {
      type: "boolean",
      holds: "Whether several choices can be picked, shown as removable chips",
    },
    empty: { type: "content", holds: "Shown when no choice matches the typed text" },
  },
  state: {
    value: {
      type: "string | string[] | null",
      holds: "The value of the selected item, or a list of values with multiple",
    },
  },
  actions: searchableChoiceActions,
  other: {
    search:
      "Finds the options for what is typed, in place of items, once typing pauses; the signal aborts when newer text is typed",
    onCreate:
      "Adds a row that creates an option from the typed text. Return its value or the option to choose it, or nothing to choose none; reject to show that it failed",
    triggerLabel: 'The name of the button that opens the list; default "Show options"',
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-combobox"><input class="culmen-combobox__input" role="combobox" type="text" id="input" aria-labelledby="label" aria-describedby="description error" aria-autocomplete="list" aria-expanded="false"><button class="culmen-combobox__trigger" type="button" aria-label="Show options" aria-expanded="false"></button></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-combobox", name: "data-size" },
      required: ["data-required", { on: "input", name: "aria-required" }],
      disabled: [
        "data-disabled",
        { on: "input", name: "disabled" },
        { on: "button", name: "disabled" },
      ],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: [
    "data-size",
    "data-multiple",
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-highlighted",
    "data-selected",
    "data-pending",
  ],
  cssVars: [
    "--culmen-combobox-bg",
    "--culmen-combobox-border",
    "--culmen-combobox-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    ArrowDown: "open the list, or highlight the next option",
    ArrowUp: "open the list, or highlight the previous option",
    Enter: "choose the highlighted option",
    Escape: "close the list, or clear the text when it is closed",
    Home: "move the cursor to the start of the text",
    End: "move the cursor to the end of the text",
    Backspace: "remove the last chip when the text is empty",
    ArrowLeft: "move from the start of the text to the chips",
    ArrowRight: "move to the next chip, or back to the text",
    Delete: "remove the focused chip",
  },
  a11y: {
    role: "combobox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["typeahead", "searchable select", "multi select", "filterable dropdown"],
  useWhen: [
    "The user picks one option from a list long enough that typing to filter helps, such as a country or a teammate",
    "The user picks several options from a long list, such as labels or reviewers: set multiple",
    "The options live on a server and are searched there",
  ],
  doNotUseWhen: [
    "The list is short and needs no search: use Select",
    "Any text is allowed and options only suggest: use TextField",
    "Running commands from anywhere in the app: use CommandPalette",
  ],
});

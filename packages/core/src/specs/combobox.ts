import { fieldData, nameData, placeholderData, searchableChoicesData } from "../field-data.ts";
import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Combobox",
  category: "forms",
  status: "beta",
  summary:
    "A text input inside a Field that filters a list of options as the user types and picks one. Built on UI SDK combobox.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    input: { element: "input" },
    trigger: { element: "button" },
    content: { element: "div" },
    item: { element: "div" },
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
    ...searchableChoicesData,
    emptyMessage: { type: "content", holds: "Shown when no choice matches the typed text" },
  },
  state: {
    value: { type: "string | null", holds: "The value of the selected item" },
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
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-highlighted",
    "data-selected",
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
  },
  a11y: {
    role: "combobox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  useWhen: [
    "The user picks one option from a list long enough that typing to filter helps, such as a country or a teammate",
  ],
  doNotUseWhen: [
    "The list is short and needs no search: use Select",
    "Any text is allowed and options only suggest: use TextField",
    "Running commands from anywhere in the app: use CommandPalette",
  ],
});

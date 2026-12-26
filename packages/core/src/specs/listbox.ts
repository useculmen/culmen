import { listAction, selectAllAction } from "../action-data.ts";
import { fieldData, nameData, searchableChoicesData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const option = (id: string, label: string) =>
  `<div class="culmen-listbox__item" role="option" id="${id}" aria-selected="false">${label}</div>`;

export default defineSpec({
  name: "Listbox",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "A list of options that stays in view and picks one, or several. It has one tab stop, and long lists scroll inside it.",
  behavior: [
    "With one choice, moving with the arrow keys or typing a name picks as it moves.",
    "With multiple, a press or Space turns one option on or off and leaves the others.",
    "The options can sit under group headings.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "span" },
    list: { element: "div" },
    item: { element: "div" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    ...searchableChoicesData,
    multiple: { type: "boolean", holds: "Whether several choices can be picked" },
  },
  state: {
    value: {
      type: "string | string[] | null",
      holds: "The value of the picked option, or a list of values with multiple",
    },
  },
  actions: { ...listAction, ...selectAllAction },
  markup: {
    html: `<div class="culmen-field"><span class="culmen-field__label culmen-listbox__label" id="label"></span><div class="culmen-listbox" role="listbox" id="list" aria-labelledby="label" aria-describedby="description error" aria-orientation="vertical">${option("utc", "UTC")}${option("cet", "Amsterdam")}${option("ist", "Kolkata")}</div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>`,
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      required: ["data-required", { on: ".culmen-listbox", name: "aria-required" }],
      disabled: [
        "data-disabled",
        { on: ".culmen-listbox", name: "aria-disabled" },
        { on: ".culmen-listbox__item", name: "aria-disabled" },
      ],
      invalid: ["data-invalid", { on: ".culmen-listbox", name: "aria-invalid" }],
    },
    forward: ".culmen-listbox",
  },
  dataAttributes: ["data-required", "data-disabled", "data-invalid"],
  cssVars: ["--culmen-listbox-bg", "--culmen-listbox-border", "--culmen-listbox-max-height"],
  keyboard: {
    Tab: "move into the list, to the picked option or the first one",
    ArrowDown: "move to the next option, and pick it unless multiple",
    ArrowUp: "move to the previous option, and pick it unless multiple",
    Home: "move to the first option",
    End: "move to the last option",
    Space: "pick the focused option, or turn it on or off with multiple",
    Enter: "pick the focused option, or turn it on or off with multiple",
    "Shift+ArrowDown": "extend the choice with multiple",
    "Shift+ArrowUp": "extend the choice with multiple",
    "Control+A": "pick every option with multiple",
  },
  a11y: {
    role: "listbox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["option list", "selectable list", "multi select"],
  useWhen: [
    "The person compares or scans the options while choosing, and there is room to keep the list in view",
    "The person picks several options from a list of about six or more",
  ],
  doNotUseWhen: [
    "Space is tight: use Select, which shows the options in a popup",
    "The list is long enough that typing to filter helps: use Combobox",
    "There are five options or fewer: use RadioGroup or CheckboxGroup",
    "Each entry opens something or has its own buttons: use Item or DataTable",
  ],
});

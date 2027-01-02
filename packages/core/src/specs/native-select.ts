import { choiceAction } from "../action-data.ts";
import { choicesData, fieldData, nameData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "NativeSelect",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "Chooses one value with the browser's own select inside a Field, styled to match Select. Works without JavaScript and uses the platform picker on phones.",
  behavior: [
    "With a mouse, a browser that can style the list of a select shows it in Culmen's look. Phones, tablets and other browsers show their own list.",
    "In plain HTML, put the text of every choice in data-choices, one on each line, and keep it up to date. It keeps the control as wide as its longest choice. Without it, the browser shows its own list.",
    "The arrow keys open the styled list. A browser whose list a script cannot open, such as Safari, chooses the next or previous option instead. In plain HTML the arrow keys do nothing there, and Enter and Space open the list.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    select: { element: "select" },
    option: { element: "option" },
    description: { element: "p" },
    error: { element: "p" },
    input: { element: "select" },
    placeholder: { element: "option" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...placeholderData, ...choicesData },
  state: {
    value: { type: "string", holds: "The value of the selected option" },
  },
  actions: choiceAction,
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="select"></label><div class="culmen-native-select" data-choices="Viewer&#10;Editor&#10;Owner&#10;Admin"><select class="culmen-native-select__input" id="select" aria-labelledby="label" aria-describedby="description error" aria-invalid="false"><option class="culmen-native-select__placeholder" value="" hidden></option><option value="viewer">Viewer</option><option value="editor">Editor</option><option value="owner" disabled>Owner</option><option value="admin">Admin</option></select></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      placeholder: ".culmen-native-select__placeholder",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-native-select", name: "data-size" },
      required: ["data-required", { on: "select", name: "required" }],
      disabled: ["data-disabled", { on: "select", name: "disabled" }],
      invalid: ["data-invalid", { on: "select", name: "aria-invalid" }],
    },
    forward: "select",
  },
  dataAttributes: ["data-size", "data-choices", "data-required", "data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-native-select-bg",
    "--culmen-native-select-border",
    "--culmen-native-select-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    ArrowDown:
      "open the styled list, or choose the next option where the browser shows its own list or a script cannot open the styled one",
    ArrowUp:
      "open the styled list, or choose the previous option where the browser shows its own list or a script cannot open the styled one",
    Enter: "open the styled list",
    Space: "open the picker",
    "Alt+ArrowDown": "open the picker, except where a script cannot open the styled list",
  },
  a11y: {
    role: "combobox",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["html select", "dropdown"],
  useWhen: [
    "Choosing one value from a list where the platform picker suits best, such as on phones or in forms that must work without JavaScript",
  ],
  doNotUseWhen: [
    "Options need rich content or custom styling inside the list: use Select",
    "The list is long and typing should filter it: use Combobox",
  ],
});

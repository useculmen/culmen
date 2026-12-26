import { textAction } from "../action-data.ts";
import { placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "InlineEdit",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "Text that turns into a field where it stands, such as a project name in a heading, and saves with Enter or on leaving the field.",
  behavior: [
    "It takes the font of the text around it, so it can sit inside a Heading or a table cell.",
    "Escape puts the old text back. Text that is refused as invalid stays in the field with its error, also when the focus leaves.",
    "The pencil shows on hover and on keyboard focus, and always on touch screens.",
    "Editing can start from elsewhere, such as Rename in a menu, through the editing prop.",
    "An agent sets the text while the field is open, and that saves it.",
  ],
  parts: {
    root: { element: "span" },
    value: { element: "button" },
    text: { element: "span" },
    icon: { element: "svg" },
    hint: { element: "span" },
    input: { element: "input" },
    error: { element: "span" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  data: {
    label: { type: "string", required: true, holds: "What the text is, such as project name" },
    ...placeholderData,
    required: { type: "boolean", holds: "Whether empty text is refused" },
  },
  state: {
    value: { type: "string", holds: "The saved text" },
  },
  actions: textAction,
  other: {
    validate:
      "Returns why a changed value is refused, shown under the field, which stays open; returning nothing accepts it",
    editing: "Whether the field is open for typing",
    defaultEditing: "Whether the field is open at first, when editing is not set",
    onEditingChange: "Runs when a person opens or closes the field",
  },
  spoken: {
    "The text is not saved": {
      says: { holds: "The problem" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<span class="culmen-inline-edit"><button class="culmen-inline-edit__value" type="button" aria-describedby="hint"><span class="culmen-inline-edit__text"></span><svg class="culmen-icon culmen-inline-edit__icon" data-size="sm" aria-hidden="true"><use href="#edit"></use></svg></button><span class="culmen-inline-edit__hint" id="hint" hidden>Edit project name</span></span>',
    slots: { value: ".culmen-inline-edit__text" },
    attributes: { disabled: ["data-disabled", { on: "button", name: "disabled" }] },
  },
  dataAttributes: ["data-disabled", "data-empty"],
  cssVars: [
    "--culmen-inline-edit-padding",
    "--culmen-inline-edit-border",
    "--culmen-inline-edit-bg",
  ],
  keyboard: {
    Enter: "start editing, or save",
    Space: "start editing",
    Escape: "stop editing and put the old text back",
    Tab: "save and move on",
  },
  a11y: {
    role: "button",
    wcag: ["1.4.3", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["editable text", "click to edit", "rename"],
  useWhen: [
    "The person reads a short text far more often than they change it, such as a title, a file name or a folder name",
  ],
  doNotUseWhen: [
    "The text is one field of a form that is saved as a whole: use TextField",
    "The text runs over several lines: use TextArea",
    "Cells of a large grid: use DataGrid, which edits in place",
  ],
});

import { fieldData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const icon = (name: string, size: string, part = "") =>
  `<svg class="culmen-icon${part}" data-size="${size}" aria-hidden="true"><use href="#${name}"></use></svg>`;

const row = (id: string, name: string) =>
  `<div class="culmen-field-list__row" role="group" aria-labelledby="${id}"><div class="culmen-field-list__header"><span class="culmen-field-list__name" id="${id}">${name}</span><button class="culmen-button culmen-icon-button culmen-field-list__menu" type="button" data-variant="ghost" data-size="sm" aria-label="Change ${name}" aria-haspopup="menu" aria-expanded="false" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"><span class="culmen-button__label">${icon("more-horizontal", "sm")}</span></button></div><div class="culmen-field-list__fields"><div class="culmen-field"><label class="culmen-field__label" id="${id}-label" for="${id}-input">City</label><input class="culmen-text-field" id="${id}-input" name="city" aria-labelledby="${id}-label" data-size="md"></div></div></div>`;

export default defineSpec({
  name: "FieldList",
  category: "forms",
  status: "beta",
  since: "0.7",
  summary:
    "Repeats a group of fields, such as the stops of a trip. A person adds, removes and reorders the rows.",
  behavior: [
    "The app holds the rows as a list of ids, and draws the fields of each one. An id stays with its row for as long as the row exists. Never use the position as the id, because what a person typed would then move to another row.",
    "Nothing changes until the app changes `rows`, so an app that refuses, asks first or waits for a server needs nothing extra.",
    "After Add the focus goes to the first field of the new row. After Remove it goes to the next row, to the one before when there is none, and to Add when the list is empty. A row that moves keeps the focus. When the person has gone on to something else in the meantime, the focus stays there.",
    "Alt with an arrow key works on the menu button of a row and on checkboxes, switches, links and plain buttons in it. Text fields, selects, radios and sliders keep those keys for themselves.",
    "With `min` rows left Remove is off, and with `max` rows Add is off. Say the limits in `description`.",
    "The menu button of a row shows while the pointer or the focus is in the row, and always on a touch screen. A single row that cannot be removed has none.",
    "The fields of a row stand side by side where they fit, and below each other where they do not.",
    "`error` is about the list as a whole and is part of the group's description. A field in a row shows its own error.",
  ],
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    rows: { element: "div" },
    row: { element: "div" },
    header: { element: "div" },
    name: { element: "span" },
    menu: { element: "button" },
    fields: { element: "div" },
    add: { element: "button" },
    error: { element: "p" },
  },
  props: { disabled: { type: "boolean", default: false } },
  needsApp: true,
  data: {
    ...fieldData,
    rows: {
      type: "list",
      of: "string",
      required: true,
      holds: "The id of each row, in order. An id never changes and is never used twice",
    },
    addLabel: { type: "string", required: true, holds: "The text of the button that adds a row" },
    min: { type: "number", holds: "The fewest rows a person can leave. 0 unless set" },
    max: { type: "number", holds: "The most rows a person can add. No limit unless set" },
  },
  other: {
    rowLabel: "Names a row from its position, counted from 0, such as `Stop 1`",
    onAdd: "Runs when a person presses Add. The app adds an id to rows",
    onRemove: "Runs with the id of the row that a person removes. The app takes it out of rows",
    onMove: "Runs with the id of the row that a person moves and its new position, counted from 0",
    children: "Draws the fields of a row from its id and its position",
  },
  spoken: {
    "A row is added": { says: "fieldList.added", priority: "next", level: "quiet" },
    "A row is removed": { says: "fieldList.removed", priority: "next", level: "quiet" },
    "A row is moved": { says: "fieldList.moved", priority: "next", level: "quiet" },
  },
  markup: {
    html: `<fieldset class="culmen-field-list" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-field-list__label" id="label"></legend><p class="culmen-field-list__description" id="description"></p><div class="culmen-field-list__rows">${row("first", "Stop 1")}${row("second", "Stop 2")}</div><button class="culmen-button culmen-field-list__add" type="button" data-variant="outline" data-size="sm">${icon("add", "md", " culmen-button__icon")}<span class="culmen-button__label">Add stop</span></button><p class="culmen-field-list__error" id="error"></p></fieldset>`,
    slots: {
      label: ".culmen-field-list__label",
      description: ".culmen-field-list__description",
      error: ".culmen-field-list__error",
    },
    attributes: { disabled: ["data-disabled", "disabled"] },
  },
  dataAttributes: ["data-disabled"],
  cssVars: ["--culmen-field-list-gap", "--culmen-field-list-column"],
  keyboard: {
    Tab: "move through the rows, to the menu button of each and then its fields, and then to Add",
    "Enter or Space": "open the menu of the focused row, or press Add",
    "Alt + ArrowUp": "move the row up, from its menu button",
    "Alt + ArrowDown": "move the row down, from its menu button",
  },
  a11y: {
    role: "group",
    wcag: [
      "1.3.1",
      "1.3.2",
      "1.4.3",
      "1.4.10",
      "2.1.1",
      "2.4.3",
      "2.4.6",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "4.1.2",
      "4.1.3",
    ],
  },
  useWhen: [
    "A form asks for the same few fields any number of times, such as stops, guests or invoice lines",
    "The order of the entries matters and a person sets it",
  ],
  doNotUseWhen: [
    "Each entry is one short text: use TagsInput",
    "The entries are chosen from a list: use CheckboxGroup, or Combobox with multiple",
    "There are many entries with the same columns: use DataGrid",
    "The entries are conditions of a filter: use QueryBuilder",
  ],
});

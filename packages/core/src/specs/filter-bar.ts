import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "FilterBar",
  category: "data-display",
  status: "beta",
  summary:
    "A row of fields that narrow a list. Each field opens an editor, and once it has a value it reads as a clause, such as Status is Todo or Done, with a button to remove it.",
  parts: {
    root: { element: "div" },
    list: { element: "ul" },
    item: { element: "li" },
    trigger: { element: "button" },
    text: { element: "span" },
    remove: { element: "button" },
    clear: { element: "button" },
    count: { element: "span" },
    editor: { element: "div" },
    options: { element: "div" },
  },
  props: {},
  data: {
    fields: {
      type: "list",
      required: true,
      of: {
        key: { type: "string", required: true, holds: "The field of a row that it filters" },
        label: { type: "string", required: true, holds: "What the field is called" },
        type: {
          type: "option",
          options: ["choice", "text", "number", "date"],
          holds: "What its values are. choice when it has options, otherwise text",
        },
        options: {
          type: "list",
          strings: true,
          of: {
            value: { type: "string", required: true, holds: "The value the option stands for" },
            label: { type: "string", required: true, holds: "What the option says" },
          },
          holds: "The values to choose from. A string stands for both value and label",
        },
      },
      holds: "The fields a person can filter by",
    },
    resultCount: { type: "number", holds: "How many results are left" },
  },
  state: {
    filters: {
      type: "readonly GridFilter[]",
      holds: "The set filters, each with a field key, a condition and its values",
    },
  },
  markup: {
    html: '<div class="culmen-filter-bar" role="group" aria-label="Filters"><ul class="culmen-filter-bar__list" role="list"><li class="culmen-filter-bar__item" data-active><button class="culmen-button culmen-filter-bar__trigger" type="button" data-variant="outline" data-size="sm" aria-haspopup="dialog" aria-expanded="false"><span class="culmen-filter-bar__text">Status is Todo or Done</span></button><button class="culmen-button culmen-icon-button culmen-filter-bar__remove" type="button" data-variant="outline" data-size="sm" aria-label="Remove the Status filter"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button></li><li class="culmen-filter-bar__item"><button class="culmen-button culmen-filter-bar__trigger" type="button" data-variant="outline" data-size="sm" aria-haspopup="dialog" aria-expanded="false"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#add"></use></svg><span class="culmen-filter-bar__text">Points</span></button></li><li class="culmen-filter-bar__item"><button class="culmen-button culmen-filter-bar__trigger" type="button" data-variant="outline" data-size="sm" aria-haspopup="dialog" aria-expanded="false"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#add"></use></svg><span class="culmen-filter-bar__text">Due</span></button></li></ul><button class="culmen-button culmen-filter-bar__clear" type="button" data-variant="ghost" data-size="sm"><span class="culmen-button__label">Clear filters</span></button><span class="culmen-filter-bar__count" role="status">12 results</span></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-active"],
  cssVars: ["--culmen-filter-bar-gap", "--culmen-filter-bar-text-size"],
  keyboard: {
    Tab: "move between the fields and the buttons that remove a filter",
    Enter: "open the editor of the focused field, and close it from a text, number or date input",
    Space: "open the editor of the focused field, or check the focused option",
    Escape: "close the editor and return focus to its field",
  },
  a11y: {
    role: "group",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.2",
      "4.1.2",
      "4.1.3",
    ],
  },
  useWhen: [
    "Narrowing a list, a table or a board by two or more fields, where every filter must match",
    "Filtering a DataTable: pass the same filters to both, and resultCount to say how many rows are left",
    "Sharing a filtered view: keep the filters in the URL with urlFilters",
  ],
  doNotUseWhen: [
    "Searching by free text alone: use InputGroup with a search input",
    "One field with a few options that switch the view: use ToggleGroup or Tabs",
    "Setting values that are saved: use a form",
  ],
});

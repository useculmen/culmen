import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "DataTable",
  category: "data-display",
  status: "beta",
  summary:
    "A Table with sortable columns, row selection and pages, driven by TanStack Table's core and announced to screen readers.",
  parts: {
    root: { element: "div" },
    table: { element: "table" },
    sort: { element: "button" },
    select: { element: "input" },
    empty: { element: "td" },
    footer: { element: "div" },
    count: { element: "span" },
    pageSize: { element: "label" },
    status: { element: "div" },
  },
  props: {
    density: { type: ["comfortable", "compact"], default: "comfortable" },
    selectable: { type: "boolean", default: false },
  },
  state: {
    sort: { type: "DataTableSort | null", holds: "The sorted column and its direction" },
    page: { type: "number", holds: "The shown page, counted from 1" },
    pageSize: { type: "number", holds: "The rows shown on each page" },
    selection: { type: "readonly string[]", holds: "The ids of the selected rows" },
  },
  markup: {
    html: '<div class="culmen-data-table"><table class="culmen-table culmen-data-table__table"><caption class="culmen-table__caption">Team members</caption><thead class="culmen-table__head"><tr class="culmen-table__row"><th class="culmen-table__header" scope="col" aria-sort="none"><button class="culmen-data-table__sort" type="button">Name</button></th><th class="culmen-table__header" scope="col">Role</th><th class="culmen-table__header" scope="col" aria-sort="none" data-align="end"><button class="culmen-data-table__sort" type="button">Age</button></th></tr></thead><tbody class="culmen-table__body"><tr class="culmen-table__row"><td class="culmen-table__cell">Ada Lovelace</td><td class="culmen-table__cell">Engineer</td><td class="culmen-table__cell" data-align="end">36</td></tr><tr class="culmen-table__row"><td class="culmen-table__cell">Grace Hopper</td><td class="culmen-table__cell">Admiral</td><td class="culmen-table__cell" data-align="end">85</td></tr><tr class="culmen-table__row"><td class="culmen-table__cell">Alan Turing</td><td class="culmen-table__cell">Researcher</td><td class="culmen-table__cell" data-align="end">41</td></tr></tbody></table><div class="culmen-data-table__footer"><nav class="culmen-pagination" aria-label="Pagination"><ul class="culmen-pagination__list"><li class="culmen-pagination__item"><a class="culmen-pagination__step" role="link" tabindex="-1" aria-disabled="true" data-step="previous" data-disabled>Previous</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=1" aria-label="Page 1" aria-current="page" data-current>1</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=2" aria-label="Page 2">2</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__step" href="?page=2" data-step="next">Next</a></li></ul></nav></div><div class="culmen-data-table__status" aria-live="polite"></div></div>',
    slots: {},
    attributes: {
      density: { on: ".culmen-data-table__table", name: "data-density" },
      selectable: "data-selectable",
    },
  },
  dataAttributes: [
    "data-density",
    "data-selectable",
    "data-selected",
    "data-align",
    "data-direction",
  ],
  cssVars: ["--culmen-data-table-sort-indicator"],
  keyboard: {
    Tab: "move between the sort buttons, the row checkboxes, the rows-per-page select and the pages",
    Enter: "sort by the focused column, then reverse it",
    Space: "toggle the focused row, or every row on the page from the header checkbox",
  },
  a11y: { role: "table", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2", "4.1.3"] },
  useWhen: ["Records the user sorts, selects or pages through, such as users, orders or files"],
  doNotUseWhen: [
    "A short, fixed set of rows the user only reads: use Table",
    "Editing cells in place with arrow-key navigation: use a data grid",
  ],
});

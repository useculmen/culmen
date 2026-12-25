import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Table",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary:
    "Rows of data in columns with headers, styled on native table elements, with a compact density, selected rows and a header that can stay in view.",
  behavior: [
    "Table draws the whole table from columns and rows, with every value as text and nothing for a missing one. Its parts take any content, such as a Badge or a Link in a cell.",
    "A table can be wider than a phone screen. Put it in an element that scrolls, with overflow-x set to auto, tabindex 0, the role group and a name, so a keyboard can scroll it too. DataTable does this by itself.",
  ],
  parts: {
    root: { element: "table" },
    caption: { element: "caption" },
    head: { element: "thead" },
    body: { element: "tbody" },
    foot: { element: "tfoot" },
    row: { element: "tr" },
    header: { element: "th" },
    cell: { element: "td" },
  },
  props: {
    density: { type: ["comfortable", "compact"], default: "comfortable" },
    stickyHeader: { type: "boolean", default: false },
  },
  data: {
    caption: { type: "content", required: true, holds: "What the table lists" },
    columns: {
      type: "list",
      most: 50,
      required: true,
      of: {
        key: { type: "string", required: true, holds: "The field of a row that it shows" },
        header: { type: "string", required: true, holds: "What its header says" },
        align: {
          type: "option",
          options: ["start", "end"],
          holds: "The side its text sits on. Put numbers at the end",
        },
      },
      holds: "The columns, in order",
    },
    rows: {
      type: "list",
      of: "row",
      most: 1000,
      required: true,
      holds: "The rows, each with a value for each column",
    },
  },
  other: {
    selected: "Highlights the row as selected; screen readers do not hear it",
    align: 'The side the text sits on; default "start", use "end" for numbers',
  },
  markup: {
    html: '<table class="culmen-table"><caption class="culmen-table__caption">Recent invoices</caption><thead class="culmen-table__head"><tr class="culmen-table__row"><th class="culmen-table__header" scope="col">Invoice</th><th class="culmen-table__header" scope="col">Status</th><th class="culmen-table__header" scope="col" data-align="end">Amount</th></tr></thead><tbody class="culmen-table__body"><tr class="culmen-table__row"><td class="culmen-table__cell">INV-001</td><td class="culmen-table__cell">Paid</td><td class="culmen-table__cell" data-align="end">$250.00</td></tr><tr class="culmen-table__row" data-selected><td class="culmen-table__cell">INV-002</td><td class="culmen-table__cell">Pending</td><td class="culmen-table__cell" data-align="end">$150.00</td></tr></tbody><tfoot class="culmen-table__foot"><tr class="culmen-table__row"><th class="culmen-table__header" scope="row" colspan="2">Total</th><td class="culmen-table__cell" data-align="end">$400.00</td></tr></tfoot></table>',
    slots: {},
    attributes: { density: "data-density", stickyHeader: "data-sticky-header" },
  },
  dataAttributes: ["data-density", "data-sticky-header", "data-selected", "data-align"],
  cssVars: [
    "--culmen-table-cell-padding-block",
    "--culmen-table-cell-padding-inline",
    "--culmen-table-rule",
    "--culmen-table-header-bg",
    "--culmen-table-header-inset",
    "--culmen-table-row-hover-bg",
    "--culmen-table-row-selected-bg",
  ],
  keyboard: {},
  a11y: { role: "table", wcag: ["1.3.1", "1.4.3", "1.4.11"] },
  searchWords: ["simple table", "html table"],
  useWhen: [
    "Comparing values across rows that share the same columns",
    "Showing records the user scans, sorts or selects",
    "More rows than fit on the screen: set stickyHeader to keep the column names in view. Under a pinned page header, set --culmen-table-header-inset to its height",
  ],
  doNotUseWhen: [
    "Laying out a page or a form: use CSS grid or flex",
    "One record's fields: use a description list",
    "Sorting, paging and selection on large data: use DataTable, which styles itself with Table",
  ],
});

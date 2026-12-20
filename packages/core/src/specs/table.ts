import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Table",
  category: "data-display",
  status: "beta",
  summary:
    "Rows of data in columns with headers, styled on native table elements, with a compact density and selected rows.",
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
  },
  markup: {
    html: '<table class="culmen-table"><caption class="culmen-table__caption">Recent invoices</caption><thead class="culmen-table__head"><tr class="culmen-table__row"><th class="culmen-table__header" scope="col">Invoice</th><th class="culmen-table__header" scope="col">Status</th><th class="culmen-table__header" scope="col" data-align="end">Amount</th></tr></thead><tbody class="culmen-table__body"><tr class="culmen-table__row"><td class="culmen-table__cell">INV-001</td><td class="culmen-table__cell">Paid</td><td class="culmen-table__cell" data-align="end">$250.00</td></tr><tr class="culmen-table__row" data-selected><td class="culmen-table__cell">INV-002</td><td class="culmen-table__cell">Pending</td><td class="culmen-table__cell" data-align="end">$150.00</td></tr></tbody><tfoot class="culmen-table__foot"><tr class="culmen-table__row"><th class="culmen-table__header" scope="row" colspan="2">Total</th><td class="culmen-table__cell" data-align="end">$400.00</td></tr></tfoot></table>',
    slots: {},
    attributes: { density: "data-density" },
  },
  dataAttributes: ["data-density", "data-selected", "data-align"],
  cssVars: [
    "--culmen-table-cell-padding-block",
    "--culmen-table-cell-padding-inline",
    "--culmen-table-rule",
    "--culmen-table-row-hover-bg",
    "--culmen-table-row-selected-bg",
  ],
  keyboard: {},
  a11y: { role: "table", wcag: ["1.3.1", "1.4.3", "1.4.11"] },
  useWhen: [
    "Comparing values across rows that share the same columns",
    "Showing records the user scans, sorts or selects",
  ],
  doNotUseWhen: [
    "Laying out a page or a form: use CSS grid or flex",
    "One record's fields: use a description list",
    "Sorting, paging and selection on large data: use DataTable, which styles itself with Table",
  ],
});

import { gridActions } from "../engines/grid/actions.ts";
import { pivotActions } from "../engines/pivot/actions.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "PivotTable",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "A table that summarizes many rows by the fields a person picks, with groups that open and close, subtotals and totals. People change what goes in rows, columns and values from menus.",
  behavior: [
    "Rows come from a PivotSource. createMemoryPivot makes one from an array and works in short slices, so 100,000 rows do not hold up the page.",
    "For millions of rows, give the pivot of a createColumnarTable to servePivot in a worker, and pass connectPivot(worker) to the table as its source. The same worker can serve the rows to a DataGrid with serveRows, and an edit there updates the pivot table.",
    "A server can be the source. It answers query with one cell for each group and each total, in any order, as GROUP BY ROLLUP (rows), ROLLUP (columns) gives them. A path shorter than the list of fields is a total, and null in a path is a missing value, so turn empty text into null before grouping.",
    "A field with type number can be summed, averaged, or shown as its lowest or highest value. Any other field can be counted. Missing values are left out.",
    "Numbers must arrive as numbers. A 5 that is text, as a CSV file gives it, is counted but left out of a sum, an average, and the lowest and highest value.",
    "To group by month or year, give createMemoryPivot a getValue that returns it, and add it as a field of its own.",
    "Groups follow the order of the options of their field, or else sort by value, with missing values last. Sorting by a column orders the groups at every level, and the total stays last.",
    "The table fills its container and scrolls inside it, so give the container a height. Only the rows near the view are in the page.",
    "It shows at most 200 columns of values, always with the total, and says how many it left out.",
    "People can select cells and copy them to a spreadsheet, as in DataGrid.",
    "Pass fixed to hide the field menus. The menus load when a person first points at the fields or moves the focus there.",
  ],
  parts: {
    root: { element: "div" },
    fields: { element: "div" },
    zone: { element: "div" },
    "zone-label": { element: "span" },
    list: { element: "ul" },
    item: { element: "li" },
    field: { element: "button" },
    add: { element: "button" },
    fold: { element: "button" },
    grid: { element: "div" },
    notice: { element: "div" },
    status: { element: "div" },
  },
  props: {
    density: { type: ["comfortable", "compact"], default: "comfortable" },
    fixed: { type: "boolean", default: false },
  },
  state: {
    layout: {
      type: "PivotLayout",
      holds: "The fields in the rows and columns, and the measures with their summary",
    },
    sort: { type: "DataTableSort | null", holds: "The sorted column and its direction" },
    collapsedGroups: { type: "readonly string[]", holds: "The ids of the groups that are closed" },
  },
  actions: { arrange: pivotActions.arrange, sort: gridActions.sort },
  other: {
    source: "Where the numbers come from: query answers the cells for the layout and filters",
    fields: "The fields a person can group by and summarize",
    filters: "Rules that a row must meet to be counted",
    empty: 'Shown when there are no rows; default "No results."',
  },
  spoken: {
    "Some columns are left out": {
      says: "pivotTable.leftOut",
      priority: "whenever",
      level: "brief",
    },
    "The table is sorted, opened or closed": {
      says: { holds: "What the change did" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-pivot-table" data-density="comfortable"><div class="culmen-pivot-table__fields" role="group" aria-label="Fields"><div class="culmen-pivot-table__zone" data-zone="rows"><span class="culmen-pivot-table__zone-label">Rows</span><ul class="culmen-pivot-table__list" role="list" aria-label="Rows"><li class="culmen-pivot-table__item"><button aria-haspopup="menu" aria-expanded="false" type="button" class="culmen-button culmen-pivot-table__field" data-variant="outline" data-size="sm"><span class="culmen-button__label">Region</span></button></li></ul><button aria-label="Add to Rows" aria-haspopup="menu" aria-expanded="false" type="button" class="culmen-button culmen-icon-button culmen-pivot-table__add" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#add"></use></svg></span></button></div><div class="culmen-pivot-table__zone" data-zone="columns"><span class="culmen-pivot-table__zone-label">Columns</span><ul class="culmen-pivot-table__list" role="list" aria-label="Columns"><li class="culmen-pivot-table__item"><button aria-haspopup="menu" aria-expanded="false" type="button" class="culmen-button culmen-pivot-table__field" data-variant="outline" data-size="sm"><span class="culmen-button__label">Year</span></button></li></ul><button aria-label="Add to Columns" aria-haspopup="menu" aria-expanded="false" type="button" class="culmen-button culmen-icon-button culmen-pivot-table__add" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#add"></use></svg></span></button></div><div class="culmen-pivot-table__zone" data-zone="measures"><span class="culmen-pivot-table__zone-label">Values</span><ul class="culmen-pivot-table__list" role="list" aria-label="Values"><li class="culmen-pivot-table__item"><button aria-haspopup="menu" aria-expanded="false" type="button" class="culmen-button culmen-pivot-table__field" data-variant="outline" data-size="sm"><span class="culmen-button__label">Sum of Revenue</span></button></li></ul><button aria-label="Add to Values" aria-haspopup="menu" aria-expanded="false" type="button" class="culmen-button culmen-icon-button culmen-pivot-table__add" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#add"></use></svg></span></button></div></div><div class="culmen-data-grid culmen-pivot-table__grid" data-density="comfortable"><div class="culmen-data-grid__viewport" aria-multiselectable="true" role="treegrid" aria-label="Sales" aria-rowcount="4" aria-colcount="4" tabindex="-1"><div class="culmen-data-grid__head" role="rowgroup"><div class="culmen-data-grid__row" role="row" aria-rowindex="1"><div class="culmen-data-grid__header" role="columnheader" aria-colindex="1" aria-sort="none" tabindex="-1" data-align="start" data-pin="start"><span class="culmen-data-grid__label">Region</span></div><div class="culmen-data-grid__header" role="columnheader" aria-colindex="2" aria-sort="none" tabindex="-1" data-align="end"><span class="culmen-data-grid__label">2025</span></div><div class="culmen-data-grid__header" role="columnheader" aria-colindex="3" aria-sort="none" tabindex="-1" data-align="end"><span class="culmen-data-grid__label">2026</span></div><div class="culmen-data-grid__header" role="columnheader" aria-colindex="4" aria-sort="none" tabindex="-1" data-align="end"><span class="culmen-data-grid__label">Total</span></div></div></div><div class="culmen-data-grid__body" role="rowgroup"><div class="culmen-data-grid__rows" role="presentation"><div class="culmen-data-grid__row" role="row" aria-rowindex="2"><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="1" aria-readonly="true" tabindex="0" data-align="start" data-pin="start">North</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="2" aria-readonly="true" tabindex="-1" data-align="end">10</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="3" aria-readonly="true" tabindex="-1" data-align="end"></div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="4" aria-readonly="true" tabindex="-1" data-align="end">10</div></div><div class="culmen-data-grid__row" role="row" aria-rowindex="3"><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="1" aria-readonly="true" tabindex="-1" data-align="start" data-pin="start">South</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="2" aria-readonly="true" tabindex="-1" data-align="end"></div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="3" aria-readonly="true" tabindex="-1" data-align="end">20</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="4" aria-readonly="true" tabindex="-1" data-align="end">20</div></div><div class="culmen-data-grid__row" role="row" aria-rowindex="4" data-total><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="1" aria-readonly="true" tabindex="-1" data-align="start" data-pin="start">Total</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="2" aria-readonly="true" tabindex="-1" data-align="end">10</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="3" aria-readonly="true" tabindex="-1" data-align="end">20</div><div class="culmen-data-grid__cell" role="gridcell" aria-colindex="4" aria-readonly="true" tabindex="-1" data-align="end">30</div></div></div></div></div><div class="culmen-data-grid__status" aria-live="polite"></div></div><div class="culmen-pivot-table__status" aria-live="polite"></div></div>',
    slots: {},
    attributes: { density: "data-density" },
  },
  dataAttributes: ["data-density", "data-zone"],
  cssVars: ["--culmen-pivot-table-gap"],
  keyboard: {
    Tab: "move through the field buttons, then into the table at the active cell, then out",
    Enter:
      "open the menu of the focused field, sort by the focused header, or open or close the focused group",
    Space: "open the menu of the focused field, or open or close the focused group",
    ArrowUp: "move up one cell, from the first row to its header",
    ArrowDown: "move down one cell",
    ArrowLeft: "move left one cell, or close the focused group",
    ArrowRight: "move right one cell, or open the focused group",
    Home: "move to the first cell of the row, or of the table with Ctrl or Cmd",
    End: "move to the last cell of the row, or of the table with Ctrl or Cmd",
    PageUp: "move up by the rows in view",
    PageDown: "move down by the rows in view",
    Escape: "close the menu and return to its button, or select only the active cell",
    "Shift+Arrow": "select more or fewer cells",
    "Ctrl+A": "select every cell",
    "Ctrl+C": "copy the selected cells",
  },
  a11y: {
    role: "treegrid",
    wcag: ["1.3.1", "1.4.1", "2.1.1", "2.4.3", "2.4.7", "2.5.7", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["crosstab", "group by"],
  useWhen: [
    "Answering how much or how many by one field and another, such as revenue by region and year",
    "Letting people choose for themselves what to group by and what to add up",
    "Very many rows, from memory or already grouped by a server",
  ],
  doNotUseWhen: [
    "Reading or editing the rows themselves: use DataGrid",
    "One list of groups with their rows: use DataTable or DataGrid with groupBy",
    "Showing a trend or comparing sizes at a glance: use Chart",
  ],
});

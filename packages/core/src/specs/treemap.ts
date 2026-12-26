import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Treemap",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "One box cut into a cell for each row, with an area in proportion to its value, so the largest parts of a whole stand out. Rows can share a color by group.",
  behavior: [
    "The area of a cell is its exact share of the whole. Groups run from large to small, and so do the cells inside each group. The arrow keys and the data table follow that order, and Home and End go to its first and last cell.",
    "With `group`, the cells of a group stand together in one color, and the legend names the groups with their totals. A group's color follows the order in which the groups first appear in `data`, so it stays when only the sizes change.",
    "A cell shows its name, and its value when there is room for both. A name wraps between words and is never cut. A cell too small for its whole name stays empty, and the tooltip, the keys and the data table give it.",
    "A value of zero, a negative value or a missing one gets no cell. It stands at the end of the data table.",
    "It takes up to 200 rows and six groups, and throws a RangeError above that. Fold the smallest ones into a row or a group called Other.",
    "With `onCellPress`, a click or Enter gives the row of a cell, and each value in the data table is a button that does the same.",
    "With `savable`, a menu above the plot saves the picture as a PNG or an SVG file, as Chart does. `--culmen-chart-height` sets the height of the plot.",
  ],
  parts: {
    root: { element: "figure" },
    cell: { element: "rect" },
    label: { element: "text" },
    value: { element: "text" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "What the treemap shows" },
    data: {
      type: "list",
      of: "row",
      most: 200,
      required: true,
      holds: "One row for each part of the whole",
    },
    x: { type: "string", required: true, holds: "The field of a row that names the part" },
    value: { type: "string", required: true, holds: "The field of a row that holds its size" },
    group: {
      type: "string",
      holds: "The field of a row that names its group, for one color for each group. Six at most",
    },
    xLabel: { type: "string", holds: "What x holds, such as Product" },
    valueLabel: { type: "string", holds: "What value holds, such as Sales" },
    groupLabel: { type: "string", holds: "What group holds, such as Region" },
    savable: {
      type: "boolean",
      holds: "Whether people can save the treemap as a PNG or an SVG file",
    },
    fileName: {
      type: "string",
      holds:
        "What the saved file is called, without its ending. The name of the treemap unless set",
    },
    dataLabel: { type: "string", holds: "What the button that opens the data table says" },
  },
  other: {
    format: "Writes a value as text; default compact notation, such as 12K",
    onCellPress:
      "Runs when a cell or its value in the data table is pressed, with its index and its row of data; without it nothing can be pressed",
  },
  spoken: {
    "A person moves to another cell with the keys": {
      says: { holds: "The name of the cell, its value, its share and its group" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<figure class="culmen-chart culmen-treemap" aria-label="Costs this year"><div class="culmen-chart__plot" tabindex="0" role="application" aria-label="Treemap. The largest: Salaries 66.1%, Hosting 22.2%, and Events 11.6%."><svg class="culmen-chart__svg" aria-hidden="true" width="448" height="256" viewBox="0 0 448 256"><rect class="culmen-treemap__cell" rx="2" data-series="2" x="0" y="0" width="295.27" height="256"></rect><rect class="culmen-treemap__cell" rx="2" data-series="2" x="297.27" y="0" width="96.74" height="256"></rect><rect class="culmen-treemap__cell" rx="2" data-series="1" x="397.01" y="0" width="50.99" height="251.49"></rect><rect class="culmen-treemap__cell" rx="2" data-series="1" x="397.01" y="253.37" width="50.99" height="2.63"></rect><text class="culmen-treemap__label" x="5" y="15">Salaries</text><text class="culmen-treemap__value" x="5" y="31">412</text><text class="culmen-treemap__label" x="302.27" y="15">Hosting</text><text class="culmen-treemap__value" x="302.27" y="31">138</text><text class="culmen-treemap__label" x="402.01" y="15">Events</text><text class="culmen-treemap__value" x="402.01" y="31">72</text></svg></div><ul class="culmen-chart__legend"><li class="culmen-chart__legend-item" data-series="2">Product 550</li><li class="culmen-chart__legend-item" data-series="1">Marketing 73</li></ul><div class="culmen-chart__status" aria-live="off"></div><details class="culmen-chart__data"><summary class="culmen-chart__data-toggle">Show data</summary><table class="culmen-chart__table"><thead><tr><th scope="col">Item</th><th scope="col">Cost</th><th scope="col">Share</th><th scope="col">Team</th></tr></thead><tbody><tr><th scope="row">Salaries</th><td>412</td><td>66.1%</td><td>Product</td></tr><tr><th scope="row">Hosting</th><td>138</td><td>22.2%</td><td>Product</td></tr><tr><th scope="row">Events</th><td>72</td><td>11.6%</td><td>Marketing</td></tr><tr><th scope="row">Tea</th><td>1</td><td>0.2%</td><td>Marketing</td></tr><tr><th scope="row">Refunds</th><td>-8</td><td></td><td>Marketing</td></tr></tbody></table></details></figure>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-series", "data-active", "data-pressable"],
  cssVars: ["--culmen-chart-height"],
  keyboard: {
    ArrowRight:
      "next cell, largest group first and by size inside a group, shown in the tooltip and announced",
    ArrowLeft: "previous cell",
    Home: "first cell, the largest one of the largest group",
    End: "last cell, the smallest one of the smallest group",
    Enter: "press the active cell, when cells can be pressed",
    Space: "press the active cell, when cells can be pressed",
    Escape: "hide the tooltip",
  },
  a11y: {
    role: "application",
    wcag: ["1.1.1", "1.3.1", "1.4.1", "1.4.3", "2.1.1", "2.4.7", "4.1.3"],
  },
  searchWords: ["tree map", "tile chart", "proportional area chart", "nested boxes"],
  useWhen: [
    "Showing which of many parts make up most of a whole, such as costs, storage or sales by product",
    "Comparing the size of up to six groups and of the parts inside them at the same time",
  ],
  doNotUseWhen: [
    "Up to six parts of a whole: use Chart with a pie or a donut, or SegmentedBar",
    "Amounts that people compare exactly: use Chart with bars",
    "Values below zero or a change over time: use Chart",
    "Files or folders that people open: use Tree",
  ],
});

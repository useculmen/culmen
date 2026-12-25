import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Chart",
  category: "data-display",
  status: "beta",
  summary:
    "Bar, line, area, pie, donut, radar, radial bar, scatter and waterfall charts drawn as SVG from geometry in @culmen/core, with a legend, a keyboard tooltip and a data table.",
  behavior: [
    "Where a row has no value, a line or an area has a gap, a bar is left out, and the tooltip and the data table stay empty. Only 0 reads as 0.",
    "A series can set its own `kind`, so lines run over bars, in a bar, line or area chart. Lines are drawn on top.",
    'A series with `axis: "end"` reads on a second axis at the right, and the legend says so. Both axes put 0 at the same height. `format` on a series writes its values and its axis.',
    "Each entry of `targets` is a dashed line with its label and value. The scale grows to include it, and the summary of the chart reads it out. Pie, donut, radar, radial and waterfall charts leave out targets. They and scatter charts leave out second axes and a series' own kind.",
    "In a scatter chart, `x` names a field with numbers, and each series is one point for each row. `bubble` names a field whose number sets the area of the points. The axes start near the lowest value, not at 0, and `xLabel` is written under the points. The keys and the data table go from the lowest `x` to the highest. A row without a number in `x` stands only in the table.",
    "A waterfall chart takes one series of changes, and each bar starts where the last one ended. `total` names a field that is true on a row that shows the total so far, as a bar from 0. A number on such a row sets the total, so an opening balance is a row with both. A row without a number changes nothing.",
    "In a waterfall chart an increase is filled and a decrease is an outline, so color is not the only sign. Changes are written with + or −, and the data table has a column for the running total.",
    "The code that draws a scatter or a waterfall chart loads when the first one shows, so an app without one does not download it. The data table is there from the start with the values of each row. The running total, the signs of the changes and the bubble sizes come with that code. When it does not load, the plot stays empty, and the next change of the data or the size of the chart tries again.",
    "With `onPointPress`, a click or Enter gives the row and the series of the nearest value, and each value in the data table is a button that does the same.",
    "The button that shows the data as a table is always there, because the table is how a screen reader reads each value. So an app does not need to add a table of its own for them.",
  ],
  parts: {
    root: { element: "figure" },
    plot: { element: "div" },
    svg: { element: "svg" },
    grid: { element: "g" },
    axis: { element: "g" },
    series: { element: "g" },
    bar: { element: "path" },
    line: { element: "path" },
    casing: { element: "path" },
    bubble: { element: "circle" },
    area: { element: "path" },
    slice: { element: "path" },
    track: { element: "path" },
    cursor: { element: "line" },
    link: { element: "line" },
    target: { element: "g" },
    press: { element: "button" },
    tooltip: { element: "div" },
    legend: { element: "ul" },
    legendItem: { element: "li" },
    status: { element: "div" },
    data: { element: "details" },
    table: { element: "table" },
    dataToggle: { element: "summary" },
  },
  props: {
    kind: {
      type: ["bar", "line", "area", "pie", "donut", "radar", "radial", "scatter", "waterfall"],
      default: "bar",
    },
    stacked: { type: "boolean", default: false },
  },
  data: {
    "aria-label": { type: "string", required: true, holds: "What the chart shows" },
    data: {
      type: "list",
      of: "row",
      most: 1000,
      required: true,
      holds: "One row for each category, in order",
    },
    x: {
      type: "string",
      required: true,
      holds:
        "The field of a row that names its category, or its number from left to right in a scatter chart",
    },
    series: {
      type: "list",
      required: true,
      of: {
        key: { type: "string", required: true, holds: "The field of a row that holds its numbers" },
        label: { type: "string", required: true, holds: "What the legend calls it" },
        kind: {
          type: "option",
          options: ["bar", "line", "area"],
          holds: "How to draw this series when it differs from the chart",
        },
        axis: {
          type: "option",
          options: ["start", "end"],
          holds: "The axis it reads on: start is the left one, and end adds one at the right",
        },
      },
      holds:
        "The measures to draw: six at most, and one in a pie, donut, radial or waterfall chart",
    },
    bubble: {
      type: "string",
      holds: "The field of a row whose number sets the size of its points in a scatter chart",
    },
    bubbleLabel: { type: "string", holds: "What that number is, such as Customers" },
    total: {
      type: "string",
      holds:
        "The field of a row that is true when its bar in a waterfall chart is the total so far",
    },
    targets: {
      type: "list",
      of: {
        label: { type: "string", required: true, holds: "What the target is, such as Goal" },
        value: { type: "number", required: true, holds: "Where the line is drawn" },
        axis: {
          type: "option",
          options: ["start", "end"],
          holds: "The axis its value is on. start unless set",
        },
      },
      holds: "Lines that mark a goal or a limit across the chart",
    },
    xLabel: { type: "string", holds: "What x holds, such as Month" },
    dataLabel: { type: "string", holds: "What the button that opens the data table says" },
  },
  other: {
    onPointPress:
      "Runs when a value is pressed, with its index, its row of data and the key of its series",
    format:
      "Writes a value as text, unless its series has its own format; default compact notation, such as 12K",
  },
  spoken: {
    "A person moves to another point with the keys": {
      says: { holds: "The point and its values" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<figure class="culmen-chart" aria-label="Visitors by month"><div class="culmen-chart__plot" role="img" tabindex="0" aria-label="Bar chart of Desktop and Mobile, January to March."><svg class="culmen-chart__svg" width="448" height="256" viewBox="0 0 448 256" aria-hidden="true"><g class="culmen-chart__grid"><line x1="48" x2="440" y1="228" y2="228"></line><line x1="48" x2="440" y1="196.57" y2="196.57"></line><line x1="48" x2="440" y1="165.14" y2="165.14"></line><line x1="48" x2="440" y1="133.71" y2="133.71"></line><line x1="48" x2="440" y1="102.29" y2="102.29"></line><line x1="48" x2="440" y1="70.86" y2="70.86"></line><line x1="48" x2="440" y1="39.43" y2="39.43"></line><line x1="48" x2="440" y1="8" y2="8"></line></g><g class="culmen-chart__axis" data-axis="y"><text x="40" y="228">0</text><text x="40" y="196.57">50</text><text x="40" y="165.14">100</text><text x="40" y="133.71">150</text><text x="40" y="102.29">200</text><text x="40" y="70.86">250</text><text x="40" y="39.43">300</text><text x="40" y="8">350</text></g><g class="culmen-chart__axis" data-axis="x"><text x="113.33" y="248">January</text><text x="244" y="248">February</text><text x="374.67" y="248">March</text></g><g class="culmen-chart__series" data-series="1"><path class="culmen-chart__bar" d="M61.07,228V115.09Q61.07,111.09 65.07,111.09H106.58Q110.58,111.09 110.58,115.09V228Z"></path><path class="culmen-chart__bar" d="M191.73,228V40.29Q191.73,36.29 195.73,36.29H237.25Q241.25,36.29 241.25,40.29V228Z"></path><path class="culmen-chart__bar" d="M322.4,228V83.03Q322.4,79.03 326.4,79.03H367.92Q371.92,79.03 371.92,83.03V228Z"></path></g><g class="culmen-chart__series" data-series="2"><path class="culmen-chart__bar" d="M116.08,228V181.71Q116.08,177.71 120.08,177.71H161.6Q165.6,177.71 165.6,181.71V228Z"></path><path class="culmen-chart__bar" d="M246.75,228V106.29Q246.75,102.29 250.75,102.29H292.27Q296.27,102.29 296.27,106.29V228Z"></path><path class="culmen-chart__bar" d="M377.42,228V156.57Q377.42,152.57 381.42,152.57H422.93Q426.93,152.57 426.93,156.57V228Z"></path></g></svg></div><ul class="culmen-chart__legend"><li class="culmen-chart__legend-item" data-series="1">Desktop</li><li class="culmen-chart__legend-item" data-series="2">Mobile</li></ul><div class="culmen-chart__status" aria-live="polite"></div><details class="culmen-chart__data"><summary class="culmen-chart__data-toggle">Show data</summary><table class="culmen-chart__table"><thead><tr><th scope="col">Month</th><th scope="col">Desktop</th><th scope="col">Mobile</th></tr></thead><tbody><tr><th scope="row">January</th><td>186</td><td>80</td></tr><tr><th scope="row">February</th><td>305</td><td>200</td></tr><tr><th scope="row">March</th><td>237</td><td>120</td></tr></tbody></table></details></figure>',
    slots: {},
    attributes: { kind: "data-kind", stacked: "data-stacked" },
  },
  dataAttributes: [
    "data-kind",
    "data-stacked",
    "data-series",
    "data-axis",
    "data-active",
    "data-line",
    "data-tone",
    "data-pressable",
  ],
  cssVars: [
    "--culmen-chart-height",
    "--culmen-chart-grid",
    "--culmen-chart-axis",
    "--culmen-chart-cursor",
    "--culmen-chart-target",
    "--culmen-chart-halo",
  ],
  keyboard: {
    ArrowRight: "next category, shown in the tooltip and announced",
    ArrowLeft: "previous category",
    Home: "first category",
    End: "last category",
    ArrowUp: "previous series, when points can be pressed",
    ArrowDown: "next series, when points can be pressed",
    Enter: "press the active point, when points can be pressed",
    Space: "press the active point, when points can be pressed",
    Escape: "hide the tooltip",
  },
  a11y: { role: "img", wcag: ["1.1.1", "1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "4.1.3"] },
  searchWords: ["graph", "bar chart", "line chart", "pie chart", "plot"],
  useWhen: [
    "Showing how one to six measures change across ordered categories, such as months",
    "Comparing amounts across a few categories",
    "Showing progress against a goal or a limit, with a target line",
    "Showing how up to six parts make up a whole, with a pie or donut",
    "Comparing a few series across five to eight shared qualities, with a radar",
    "Showing whether two measures move together, such as price and sales, with a scatter chart",
    "Showing how increases and decreases lead from one total to the next, such as a budget or a cash balance, with a waterfall chart",
    "Comparing up to six amounts as rings, such as progress toward goals, with a radial bar chart",
  ],
  doNotUseWhen: [
    "A single headline number: show the number",
    "Exact values the user must read or compare row by row: use Table",
    "Comparing the size of two measures on different scales: use two charts. A second axis only shows whether they rise and fall together",
  ],
});

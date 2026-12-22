import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Chart",
  category: "data-display",
  status: "beta",
  summary:
    "Bar, line, area, pie, donut, radar and radial bar charts drawn as SVG from geometry in @culmen/core, with a legend, a keyboard tooltip and a data table.",
  behavior: [
    "Where a row has no value, a line or an area has a gap, a bar is left out, and the tooltip and the data table stay empty. Only 0 reads as 0.",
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
    area: { element: "path" },
    slice: { element: "path" },
    track: { element: "path" },
    cursor: { element: "line" },
    tooltip: { element: "div" },
    legend: { element: "ul" },
    legendItem: { element: "li" },
    status: { element: "div" },
    data: { element: "details" },
    table: { element: "table" },
    dataToggle: { element: "summary" },
  },
  props: {
    kind: { type: ["bar", "line", "area", "pie", "donut", "radar", "radial"], default: "bar" },
    stacked: { type: "boolean", default: false },
  },
  markup: {
    html: '<figure class="culmen-chart" aria-label="Visitors by month"><div class="culmen-chart__plot" role="img" tabindex="0" aria-label="Bar chart of Desktop and Mobile, January to March."><svg class="culmen-chart__svg" width="448" height="256" viewBox="0 0 448 256" aria-hidden="true"><g class="culmen-chart__grid"><line x1="48" x2="440" y1="228" y2="228"></line><line x1="48" x2="440" y1="196.57" y2="196.57"></line><line x1="48" x2="440" y1="165.14" y2="165.14"></line><line x1="48" x2="440" y1="133.71" y2="133.71"></line><line x1="48" x2="440" y1="102.29" y2="102.29"></line><line x1="48" x2="440" y1="70.86" y2="70.86"></line><line x1="48" x2="440" y1="39.43" y2="39.43"></line><line x1="48" x2="440" y1="8" y2="8"></line></g><g class="culmen-chart__axis" data-axis="y"><text x="40" y="228">0</text><text x="40" y="196.57">50</text><text x="40" y="165.14">100</text><text x="40" y="133.71">150</text><text x="40" y="102.29">200</text><text x="40" y="70.86">250</text><text x="40" y="39.43">300</text><text x="40" y="8">350</text></g><g class="culmen-chart__axis" data-axis="x"><text x="113.33" y="248">January</text><text x="244" y="248">February</text><text x="374.67" y="248">March</text></g><g class="culmen-chart__series" data-series="1"><path class="culmen-chart__bar" d="M61.07,228V115.09Q61.07,111.09 65.07,111.09H106.58Q110.58,111.09 110.58,115.09V228Z"></path><path class="culmen-chart__bar" d="M191.73,228V40.29Q191.73,36.29 195.73,36.29H237.25Q241.25,36.29 241.25,40.29V228Z"></path><path class="culmen-chart__bar" d="M322.4,228V83.03Q322.4,79.03 326.4,79.03H367.92Q371.92,79.03 371.92,83.03V228Z"></path></g><g class="culmen-chart__series" data-series="2"><path class="culmen-chart__bar" d="M116.08,228V181.71Q116.08,177.71 120.08,177.71H161.6Q165.6,177.71 165.6,181.71V228Z"></path><path class="culmen-chart__bar" d="M246.75,228V106.29Q246.75,102.29 250.75,102.29H292.27Q296.27,102.29 296.27,106.29V228Z"></path><path class="culmen-chart__bar" d="M377.42,228V156.57Q377.42,152.57 381.42,152.57H422.93Q426.93,152.57 426.93,156.57V228Z"></path></g></svg></div><ul class="culmen-chart__legend"><li class="culmen-chart__legend-item" data-series="1">Desktop</li><li class="culmen-chart__legend-item" data-series="2">Mobile</li></ul><div class="culmen-chart__status" aria-live="polite"></div><details class="culmen-chart__data"><summary class="culmen-chart__data-toggle">Show data</summary><table class="culmen-chart__table"><thead><tr><th scope="col">Month</th><th scope="col">Desktop</th><th scope="col">Mobile</th></tr></thead><tbody><tr><th scope="row">January</th><td>186</td><td>80</td></tr><tr><th scope="row">February</th><td>305</td><td>200</td></tr><tr><th scope="row">March</th><td>237</td><td>120</td></tr></tbody></table></details></figure>',
    slots: {},
    attributes: { kind: "data-kind", stacked: "data-stacked" },
  },
  dataAttributes: ["data-kind", "data-stacked", "data-series", "data-axis", "data-active"],
  cssVars: [
    "--culmen-chart-height",
    "--culmen-chart-grid",
    "--culmen-chart-axis",
    "--culmen-chart-cursor",
  ],
  keyboard: {
    ArrowRight: "next category, shown in the tooltip and announced",
    ArrowLeft: "previous category",
    Home: "first category",
    End: "last category",
    Escape: "hide the tooltip",
  },
  a11y: { role: "img", wcag: ["1.1.1", "1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "4.1.3"] },
  useWhen: [
    "Showing how one to six measures change across ordered categories, such as months",
    "Comparing amounts across a few categories",
    "Showing how up to six parts make up a whole, with a pie or donut",
    "Comparing a few series across five to eight shared qualities, with a radar",
    "Comparing up to six amounts as rings, such as progress toward goals, with a radial bar chart",
  ],
  doNotUseWhen: [
    "A single headline number: show the number",
    "Exact values the user must read or compare row by row: use Table",
    "Two measures on different scales: use two charts, never two y axes",
  ],
});

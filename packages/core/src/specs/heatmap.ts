import { defineSpec } from "../spec.ts";

const column = (label: string) =>
  `<th class="culmen-heatmap__column" scope="col"><span class="culmen-heatmap__label">${label}</span></th>`;

const cell = (level: number, value: string) =>
  `<td class="culmen-heatmap__cell" data-level="${level}">${value}</td>`;

const row = (label: string, cells: string) =>
  `<tr><th class="culmen-heatmap__row" scope="row"><span class="culmen-heatmap__label">${label}</span></th>${cells}</tr>`;

const step = (level: number) => `<span class="culmen-heatmap__step" data-level="${level}"></span>`;

export default defineSpec({
  name: "Heatmap",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "A table that colors each cell by its number in five steps, so a pattern across two sets of categories shows at a glance, such as calls by day and hour.",
  behavior: [
    "`x`, `y` and `value` name the fields of a row that hold its column, its row and its number. Columns and rows appear in the order first seen in the data.",
    "A cell with no row, or whose value is not a number, is blank and never 0. When two rows fill the same cell, the last one wins.",
    "The steps run from the lowest to the highest value, or between `min` and `max` when given. A value outside them takes the first or the last step, and values that are all equal take the middle one.",
    "When the lowest is below 0 and the highest above it, the scale has two sides: 0 is neutral, two steps of a second color show values below it and two steps of the first show values above. The larger of the two distances from 0 sets the size of a step on both sides, so their colors compare. The legend then shows the lowest value, 0 and the highest.",
    "Where the table is wider than its space, it scrolls sideways and the row headers stay in view.",
  ],
  parts: {
    root: { element: "div" },
    scroll: { element: "div" },
    table: { element: "table" },
    caption: { element: "caption" },
    title: { element: "span" },
    axis: { element: "th" },
    column: { element: "th" },
    row: { element: "th" },
    label: { element: "span" },
    cell: { element: "td" },
    legend: { element: "div" },
    end: { element: "span" },
    step: { element: "span" },
    zero: { element: "span" },
  },
  props: {},
  data: {
    caption: { type: "string", required: true, holds: "What the table shows" },
    data: {
      type: "list",
      of: "row",
      most: 1000,
      required: true,
      holds: "One row for each filled cell",
    },
    x: { type: "string", required: true, holds: "The field of a row that names its column" },
    y: { type: "string", required: true, holds: "The field of a row that names its row" },
    value: { type: "string", required: true, holds: "The field of a row that holds its number" },
    xLabel: { type: "string", holds: "What the columns are, such as Hour" },
    yLabel: { type: "string", holds: "What the rows are, such as Day" },
    min: { type: "number", holds: "The number of the first step. The lowest value when left out" },
    max: { type: "number", holds: "The number of the last step. The highest value when left out" },
  },
  other: {
    format: "Intl.NumberFormat options for how the values are written, such as a currency",
  },
  markup: {
    html: `<div class="culmen-heatmap"><div class="culmen-heatmap__scroll" role="region" tabindex="0" aria-labelledby="caption"><table class="culmen-heatmap__table"><caption class="culmen-heatmap__caption" id="caption"><span class="culmen-heatmap__title">Calls by day and hour</span></caption><thead><tr><td class="culmen-heatmap__axis"></td>${column("09:00")}${column("12:00")}${column("15:00")}</tr></thead><tbody>${row("Monday", cell(1, "2") + cell(4, "14") + cell(2, "8"))}${row("Tuesday", cell(1, "5") + cell(5, "22") + '<td class="culmen-heatmap__cell"></td>')}</tbody></table></div><div class="culmen-heatmap__legend" aria-hidden="true"><span class="culmen-heatmap__end">2</span>${[1, 2, 3, 4, 5].map(step).join("")}<span class="culmen-heatmap__end">22</span></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-level", "data-scale"],
  cssVars: [
    "--culmen-heatmap-bg",
    "--culmen-heatmap-hue",
    "--culmen-heatmap-low-hue",
    "--culmen-heatmap-gap",
  ],
  keyboard: {
    Tab: "focus the region that scrolls the table",
    ArrowRight: "scroll the focused table sideways",
    ArrowLeft: "scroll back",
  },
  a11y: { role: "table", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10", "2.1.1", "2.4.7"] },
  searchWords: ["heat map", "density", "cohort"],
  useWhen: [
    "Finding where numbers are high or low across two sets of categories, such as day and hour",
    "The person needs each number as well as the pattern",
  ],
  doNotUseWhen: [
    "One number for each category: use Chart or SegmentedBar",
    "Following a change over time: use Chart with a line",
    "Several measures for each row, or values that are not numbers: use Table",
  ],
});

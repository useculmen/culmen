import { defineSpec } from "../spec.ts";

const segment = (series: number, share: number) =>
  `<div class="culmen-segmented-bar__segment" data-series="${series}" style="inline-size: ${share}%;"></div>`;

const item = (series: number, label: string, value: string) =>
  `<li class="culmen-segmented-bar__item" data-series="${series}"><span class="culmen-segmented-bar__label">${label}</span><span class="culmen-segmented-bar__value">${value}</span></li>`;

export default defineSpec({
  name: "SegmentedBar",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "One bar split into up to six parts of a whole, with a list that names each part and gives its value, such as storage by file type.",
  parts: {
    root: { element: "figure" },
    track: { element: "div" },
    segment: { element: "div" },
    legend: { element: "ul" },
    item: { element: "li" },
    label: { element: "span" },
    value: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md"], default: "md" },
  },
  other: {
    segments: "The parts, at most 6, each with a label and a value; more throws an error",
    max: "The value that a full bar stands for; default, or when the parts exceed it, their sum",
    remainderLabel: "Names what is left of max and adds it to the legend; needs max",
    format: "Intl.NumberFormat options for how the values are written, such as a currency",
  },
  markup: {
    html: `<figure class="culmen-segmented-bar" aria-label="Storage by file type"><div class="culmen-segmented-bar__track" aria-hidden="true">${segment(1, 40)}${segment(2, 25)}${segment(3, 10)}</div><ul class="culmen-segmented-bar__legend" role="list">${item(1, "Images", "40")}${item(2, "Documents", "25")}${item(3, "Video", "10")}<li class="culmen-segmented-bar__item" data-remainder><span class="culmen-segmented-bar__label">Free</span><span class="culmen-segmented-bar__value">25</span></li></ul></figure>`,
    slots: {},
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size", "data-series", "data-remainder"],
  cssVars: [
    "--culmen-segmented-bar-height",
    "--culmen-segmented-bar-gap",
    "--culmen-segmented-bar-track",
  ],
  keyboard: {},
  a11y: { role: "figure", wcag: ["1.1.1", "1.3.1", "1.4.1", "1.4.11"] },
  searchWords: ["stacked bar", "usage breakdown", "test results"],
  useWhen: [
    "Showing how two to six amounts share one total, in less space than a chart",
    "Showing what fills a limit, such as storage or a budget: set max to the limit and remainderLabel to a name for what is left, such as Free, so the list gives it too",
    "Showing the totals of a test run, such as passed, failed and skipped, above its TerminalOutput",
  ],
  doNotUseWhen: [
    "Warning that a limit was passed: parts that add up to more than max fill the whole bar, so say it in an Alert",
    "One value against a known range: use Meter",
    "Progress of a task: use Progress",
    "Comparing the parts of several totals: use Chart with stacked bars",
    "More than six parts: group the smallest into Other",
  ],
});

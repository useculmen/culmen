import { defineSpec } from "../spec.ts";

const step = (label: string, value: string, share: number, rate = "") =>
  `<li class="culmen-funnel__step"><span class="culmen-funnel__label">${label}</span><span class="culmen-funnel__value">${value}</span><div class="culmen-funnel__track" aria-hidden="true"><div class="culmen-funnel__bar" style="--culmen-funnel-share: ${share}%;"></div></div>${rate && `<span class="culmen-funnel__rate">${rate} continued</span>`}</li>`;

export default defineSpec({
  name: "Funnel",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "An ordered list of steps with the number at each, a bar as wide as its share of the first step, and the percentage that continued from the step before.",
  behavior: [
    "The first step shows no percentage, and neither does a step after a 0.",
    "A step larger than the first fills its bar and no more. Its percentage can be over 100%.",
    "A value that is not a finite number reads as Unknown, with an empty bar. A negative value counts as 0 in the bar and the percentage.",
    "Numbers and percentages follow the current locale. `format` takes Intl.NumberFormat options for the numbers.",
  ],
  parts: {
    root: { element: "ol" },
    step: { element: "li" },
    label: { element: "span" },
    value: { element: "span" },
    track: { element: "div" },
    bar: { element: "div" },
    rate: { element: "span" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "What the funnel follows" },
    steps: {
      type: "list",
      required: true,
      of: {
        label: { type: "string", required: true, holds: "What the step is" },
        value: { type: "number", required: true, holds: "How many reached it" },
      },
      holds: "The steps, first to last",
    },
  },
  other: {
    format:
      "Intl.NumberFormat options for how the value of each step is written, such as a currency",
  },
  markup: {
    html: `<ol class="culmen-funnel" role="list" aria-label="Signup">${step("Visited", "12,000", 100)}${step("Signed up", "4,500", 37.5, "37.5%")}${step("Paid", "900", 7.5, "20%")}</ol>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: [
    "--culmen-funnel-gap",
    "--culmen-funnel-height",
    "--culmen-funnel-fill",
    "--culmen-funnel-track",
  ],
  keyboard: {},
  a11y: { role: "list", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11"] },
  searchWords: ["conversion"],
  useWhen: [
    "Showing how many people or items remain after each step of one path, such as signup or checkout",
    "Finding the step where most drop out",
  ],
  doNotUseWhen: [
    "Parts of one total that do not follow each other: use SegmentedBar",
    "Where someone is in a task with several steps: use Stepper",
    "Comparing amounts across categories: use Chart",
  ],
});

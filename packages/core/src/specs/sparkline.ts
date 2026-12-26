import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Sparkline",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "A small line without axes that shows the recent path of one number, sized to sit beside the number it explains.",
  parts: {
    root: { element: "svg" },
    line: { element: "path" },
    area: { element: "path" },
    end: { element: "path" },
  },
  props: {
    tone: { type: ["accent", "neutral", "positive", "negative"], default: "accent" },
    area: { type: "boolean", default: false },
  },
  data: {
    values: { type: "list", of: "number", required: true, holds: "The numbers, oldest first" },
    label: { type: "string", required: true, holds: "What the line shows, for screen readers" },
  },
  other: {
    decorative:
      "Says that the line adds nothing to the text beside it, so screen readers skip it; give this or label",
  },
  markup: {
    html: '<svg class="culmen-sparkline" viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label="Revenue rose from $31k to $48k in six weeks"><path class="culmen-sparkline__area" d="M0,29C6.67,26.71,13.33,24.41,20,24.41C26.67,24.41,33.33,25.94,40,25.94C46.67,25.94,53.33,19.06,60,16.76C66.67,14.47,73.33,14.47,80,12.18C86.67,9.88,93.33,6.44,100,3L100,32C93.33,32,86.67,32,80,32C73.33,32,66.67,32,60,32C53.33,32,46.67,32,40,32C33.33,32,26.67,32,20,32C13.33,32,6.67,32,0,32Z"></path><path class="culmen-sparkline__line" d="M0,29C6.67,26.71,13.33,24.41,20,24.41C26.67,24.41,33.33,25.94,40,25.94C46.67,25.94,53.33,19.06,60,16.76C66.67,14.47,73.33,14.47,80,12.18C86.67,9.88,93.33,6.44,100,3"></path><path class="culmen-sparkline__end" d="M100,3h0"></path></svg>',
    slots: {},
    attributes: { tone: "data-tone", area: "data-area" },
  },
  dataAttributes: ["data-tone", "data-area"],
  cssVars: ["--culmen-sparkline-height", "--culmen-sparkline-color"],
  keyboard: {},
  a11y: { role: "img", wcag: ["1.1.1", "1.4.1", "1.4.11"] },
  searchWords: ["mini chart", "trend line", "inline chart"],
  useWhen: [
    "Showing how a key figure moved recently, inside a Stat or a table cell",
    "The text beside it already says how the number changed: mark the line decorative, otherwise give it a label that says what it shows",
    "A value is missing: pass null for it, which leaves a gap in the line",
  ],
  doNotUseWhen: [
    "The person needs to read values, dates or an axis: use Chart",
    "Comparing the size of several numbers: each line has its own scale, so use Chart or Table",
    "A value against a known range: use Meter",
  ],
});

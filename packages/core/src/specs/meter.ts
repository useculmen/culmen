import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Meter",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "A bar or a gauge that shows a measurement within a known range, such as how much of a model's context window or a budget is used.",
  behavior: [
    "Meter draws the label, the value and the bar from its label and value. Compose the parts for any other layout.",
    'With `shape="arc"` it is a gauge: an arc of three quarters of a turn, with the value inside and the label below. `--culmen-meter-size` and `--culmen-meter-thickness` set how large the arc is and how wide its line. The center suits a short value, such as a percentage: a longer one wraps inside the arc.',
  ],
  parts: {
    root: { element: "div" },
    label: { element: "span" },
    value: { element: "span" },
    track: { element: "div" },
    indicator: { element: "div" },
  },
  props: {
    tone: { type: ["neutral", "success", "warning", "danger"], default: "neutral" },
    shape: { type: ["bar", "arc"], default: "bar" },
  },
  data: {
    label: { type: "content", required: true, holds: "What is measured" },
    value: { type: "number", required: true, holds: "The reading" },
    min: { type: "number", holds: "The lowest reading, 0 at first" },
    max: { type: "number", holds: "The highest reading, 100 at first" },
  },
  markup: {
    html: '<div class="culmen-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72" aria-valuetext="72%" aria-labelledby="label" style="--meter-value: 72%"><span class="culmen-meter__label" id="label">Context window</span><span class="culmen-meter__value" aria-hidden="true">72%</span><div class="culmen-meter__track"><div class="culmen-meter__indicator" style="inline-size: 72%"></div></div></div>',
    slots: {},
    attributes: { tone: "data-tone", shape: "data-shape" },
  },
  dataAttributes: ["data-tone", "data-shape"],
  cssVars: [
    "--culmen-meter-height",
    "--culmen-meter-track",
    "--culmen-meter-indicator",
    "--culmen-meter-size",
    "--culmen-meter-thickness",
  ],
  keyboard: {},
  a11y: { role: "meter", wcag: ["1.3.1", "1.4.1", "1.4.11", "4.1.2"] },
  searchWords: ["gauge", "radial gauge", "speedometer", "dial", "usage bar", "quota"],
  useWhen: [
    "Showing a reading within a known range, such as context window use, a spending limit or storage",
    "Giving one reading a place of its own on a dashboard, with the arc",
  ],
  doNotUseWhen: [
    "A task that moves toward completion: use Progress",
    "Work of unknown length: use Spinner",
    "A value the person can change: use Slider",
  ],
});

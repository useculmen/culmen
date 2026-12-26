import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Progress",
  category: "feedback",
  status: "beta",
  since: "0.2",
  summary:
    "A bar that fills as a task of known length completes, or moves without a value while its length is unknown.",
  behavior: [
    "Progress draws the label, the value and the bar from its label and value. With no value it shows that the length is unknown. Compose the parts for any other layout.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "span" },
    value: { element: "span" },
    track: { element: "div" },
    indicator: { element: "div" },
  },
  props: {},
  data: {
    label: { type: "content", required: true, holds: "The task" },
    value: { type: "number", holds: "How much is done, or nothing while the length is unknown" },
    max: { type: "number", holds: "The value when the task is done, 100 at first" },
  },
  markup: {
    html: '<div class="culmen-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-valuetext="40%" aria-labelledby="label" data-progressing><span class="culmen-progress__label" id="label" data-progressing>Uploading report</span><span class="culmen-progress__value" aria-hidden="true" data-progressing>40%</span><div class="culmen-progress__track" data-progressing><div class="culmen-progress__indicator" data-progressing style="inline-size: 40%"></div></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-progressing", "data-complete", "data-indeterminate"],
  cssVars: ["--culmen-progress-height", "--culmen-progress-track", "--culmen-progress-indicator"],
  keyboard: {},
  a11y: { role: "progressbar", wcag: ["1.3.1", "1.4.11", "2.2.2", "2.3.3", "4.1.2"] },
  searchWords: ["progress bar", "loading bar", "percentage bar"],
  useWhen: [
    "Showing how far an upload, export or setup has come",
    "A task whose length is unknown at first but that will report progress",
  ],
  doNotUseWhen: [
    "A value within a known range that is not a task, such as disk usage: use Meter",
    "Work that never reports progress: use Spinner",
  ],
});

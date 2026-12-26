import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Spinner",
  category: "feedback",
  status: "beta",
  since: "0.2",
  summary:
    "A turning ring that shows work in progress of unknown length, announced by its label as a status.",
  behavior: ["It stays invisible for the first 300 ms, so short waits show no flicker."],
  parts: {
    root: { element: "span" },
    label: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  other: {
    label: "What is loading, not shown, and read to screen readers after a short delay",
  },
  spoken: {
    "It has been on the page long enough to be seen": {
      says: { holds: "The label" },
      priority: "whenever",
      level: "brief",
    },
  },
  markup: {
    html: '<span class="culmen-spinner" role="status"><span class="culmen-spinner__label"></span></span>',
    slots: { label: ".culmen-spinner__label" },
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size"],
  cssVars: ["--culmen-spinner-size", "--culmen-spinner-width"],
  keyboard: {},
  a11y: { role: "status", wcag: ["1.3.1", "1.4.11", "2.3.3", "4.1.3"] },
  searchWords: ["loader", "loading", "loading indicator", "busy"],
  useWhen: [
    "Waiting on work whose length is unknown, such as a request",
    "Filling a region whose content shape is unknown while it loads",
  ],
  doNotUseWhen: [
    "Progress can be measured, or the wait passes about 10 seconds: use Progress",
    "The shape of the loading content is known: use Skeleton",
    "A button is busy: use Button with loading",
  ],
});

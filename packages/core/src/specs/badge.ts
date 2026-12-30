import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Badge",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary: "A short label for a status, count or category, in a neutral, accent or status color.",
  parts: {
    root: { element: "span" },
  },
  props: {
    variant: {
      type: ["neutral", "accent", "success", "warning", "danger"],
      default: "neutral",
    },
  },
  data: { children: { type: "content", required: true, holds: "The label" } },
  markup: {
    html: '<span class="culmen-badge"></span>',
    slots: { children: ".culmen-badge" },
    attributes: { variant: "data-variant" },
  },
  dataAttributes: ["data-variant"],
  cssVars: ["--culmen-badge-bg", "--culmen-badge-fg", "--culmen-badge-border"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.1", "1.4.3"] },
  searchWords: ["pill", "chip", "tag", "status label", "status dot"],
  useWhen: [
    "Labelling an item with a status such as Paid or Failed",
    "Showing a count or a category next to a name",
  ],
  doNotUseWhen: [
    "The label is an action: use Button",
    "The message needs a sentence: use Alert",
    "Color is the only way the status shows: put the status in the text",
  ],
});

import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Heading",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary:
    "A section title whose level sets the document outline and whose size is chosen separately.",
  parts: { root: { element: "h2" } },
  props: {
    size: { type: ["sm", "md", "lg", "xl", "2xl"], default: "lg" },
  },
  data: {
    children: { type: "content", required: true, holds: "The title" },
    level: {
      type: "option",
      options: [1, 2, 3, 4, 5, 6],
      holds: "The heading level in the outline of the page, 2 at first",
    },
  },
  markup: {
    html: '<h2 class="culmen-heading"></h2>',
    slots: { children: ".culmen-heading" },
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size"],
  cssVars: ["--culmen-heading-size"],
  keyboard: {},
  a11y: { role: "heading", wcag: ["1.3.1", "2.4.6", "2.4.10"] },
  searchWords: ["title", "h1"],
  useWhen: ["Titling a page, a section or a card, with the level that fits the outline"],
  doNotUseWhen: [
    "Making body text look bold or large: use Text",
    "Skipping a level to get a smaller size: keep the level and set size",
  ],
});

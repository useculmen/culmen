import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Separator",
  category: "layout",
  status: "beta",
  since: "0.2",
  summary: "A thin rule between groups of content, horizontal or vertical.",
  parts: {
    root: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  data: {},
  other: {
    decorative: "Hides the line from screen readers, for a line that only looks; default false",
  },
  markup: {
    html: '<div class="culmen-separator" role="separator"></div>',
    slots: {},
    attributes: { orientation: ["data-orientation", "aria-orientation"] },
  },
  dataAttributes: ["data-orientation"],
  cssVars: ["--culmen-separator-color", "--culmen-separator-thickness"],
  keyboard: {},
  a11y: { role: "separator", wcag: ["1.3.1", "1.4.11"] },
  searchWords: ["divider", "horizontal rule", "hr", "line"],
  useWhen: [
    "Dividing groups in a menu, toolbar, sidebar or list",
    "Splitting sections of a card or a page where spacing alone is not enough",
  ],
  doNotUseWhen: [
    "Spacing alone separates the groups: use space instead",
    "A border belongs to a container: style the container",
  ],
});

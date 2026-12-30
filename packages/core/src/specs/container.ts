import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Container",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary:
    "Centers page content at a readable maximum width with side padding, and is a size container for what is inside.",
  parts: { root: { element: "div" } },
  props: {
    size: { type: ["sm", "md", "lg", "xl", "full"], default: "lg" },
  },
  other: {
    as: 'The element to render; default "div"',
  },
  markup: {
    html: '<div class="culmen-container"></div>',
    slots: { children: ".culmen-container" },
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size"],
  cssVars: ["--culmen-container-max", "--culmen-container-padding"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.4.8", "1.4.10"] },
  searchWords: ["max width", "wrapper", "page width", "center content"],
  useWhen: ["Holding the content of a page or a section at a readable width"],
  doNotUseWhen: [
    "Framing a group with a border and background: use Card",
    "The whole application frame with header and sidebar: use AppShell",
  ],
});

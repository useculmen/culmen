import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "VisuallyHidden",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary: "Hides content from sight while keeping it available to screen readers.",
  parts: { root: { element: "span" } },
  props: {
    focusable: { type: "boolean", default: false },
  },
  markup: {
    html: '<span class="culmen-visually-hidden"></span>',
    slots: { children: ".culmen-visually-hidden" },
    attributes: { focusable: "data-focusable" },
  },
  dataAttributes: ["data-focusable"],
  cssVars: [],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.1.1", "1.3.1", "2.4.1"] },
  searchWords: ["screen reader only", "sr only", "screen reader text"],
  useWhen: [
    "Adding context a sighted person gets from layout, such as a column's meaning",
    "A skip link that appears when it takes focus, with focusable set",
  ],
  doNotUseWhen: [
    "Naming an icon-only button: use IconButton and its label",
    "Hiding content from everyone: use the hidden attribute",
  ],
});

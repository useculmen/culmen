import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Stack",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary: "Lays children out in one column or one row with an even gap from the space scale.",
  parts: { root: { element: "div" } },
  props: {
    direction: { type: ["column", "row"], default: "column" },
    gap: { type: ["0", "1", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20"], default: "3" },
    align: { type: ["stretch", "start", "center", "end", "baseline"], default: "stretch" },
    justify: { type: ["start", "center", "end", "between"], default: "start" },
    wrap: { type: "boolean", default: false },
  },
  data: { children: { type: "components", required: true, holds: "What the stack lays out" } },
  other: {
    as: 'The element to render; default "div"',
  },
  markup: {
    html: '<div class="culmen-stack"></div>',
    slots: { children: ".culmen-stack" },
    attributes: {
      direction: "data-direction",
      gap: "data-gap",
      align: "data-align",
      justify: "data-justify",
      wrap: "data-wrap",
    },
  },
  dataAttributes: ["data-direction", "data-gap", "data-align", "data-justify", "data-wrap"],
  cssVars: ["--culmen-stack-gap"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.2", "1.4.10"] },
  searchWords: ["flex", "vstack", "hstack", "spacing", "layout", "flex row", "flex column"],
  useWhen: [
    "Spacing a run of elements evenly down a column or along a row",
    "Replacing one-off margins between siblings",
  ],
  doNotUseWhen: [
    "Items sit in columns and rows at once: use Grid",
    "The group is one control made of buttons: use ButtonGroup or Toolbar",
  ],
});

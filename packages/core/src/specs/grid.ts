import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Grid",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary:
    "Lays children out in equal columns, either a fixed count or as many as fit the space it is given.",
  parts: { root: { element: "div" } },
  props: {
    columns: { type: ["auto", "1", "2", "3", "4", "6", "12"], default: "auto" },
    gap: { type: ["0", "1", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20"], default: "4" },
  },
  data: { children: { type: "components", required: true, holds: "What the grid lays out" } },
  other: {
    as: 'The element to render; default "div"',
  },
  markup: {
    html: '<div class="culmen-grid"></div>',
    slots: { children: ".culmen-grid" },
    attributes: { columns: "data-columns", gap: "data-gap" },
  },
  dataAttributes: ["data-columns", "data-gap"],
  cssVars: ["--culmen-grid-gap", "--culmen-grid-min"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.2", "1.4.10"] },
  searchWords: ["columns", "layout grid", "tiles"],
  useWhen: [
    "Laying out cards or fields in equal columns",
    "Letting the column count follow the width of the container with columns set to auto",
  ],
  doNotUseWhen: [
    "A single row or column: use Stack",
    "Rows and columns of data with headers: use Table",
  ],
});

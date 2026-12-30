import { defineSpec } from "../spec.ts";

const item = (term: string, details: string) =>
  `<div class="culmen-description-list__item"><dt class="culmen-description-list__term">${term}</dt><dd class="culmen-description-list__details">${details}</dd></div>`;

export default defineSpec({
  name: "DescriptionList",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "Pairs of a term and its details, such as the fields of a record or the answers of a form, in rows or in a grid.",
  behavior: ["DescriptionList draws its rows from items. Compose the parts for any other layout."],
  parts: {
    root: { element: "dl" },
    item: { element: "div" },
    term: { element: "dt" },
    details: { element: "dd" },
  },
  props: {
    layout: { type: ["rows", "grid"], default: "rows" },
    divided: { type: "boolean", default: false },
  },
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        term: { type: "content", required: true, holds: "The name of the field" },
        details: { type: "content", required: true, holds: "Its value" },
      },
      holds: "The pairs",
    },
  },
  other: {
    term: "The name of the item, shown beside or above its details",
  },
  markup: {
    html: `<dl class="culmen-description-list">${item("Owner", "Ada Okafor")}${item("Team", "Platform")}${item("Due", "October 22, 2026")}</dl>`,
    slots: {},
    attributes: { layout: "data-layout", divided: "data-divided" },
  },
  dataAttributes: ["data-layout", "data-divided"],
  cssVars: [
    "--culmen-description-list-gap",
    "--culmen-description-list-term-size",
    "--culmen-description-list-column-size",
  ],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3", "1.4.10"] },
  searchWords: ["key value", "details list", "properties", "definition list", "key value pairs"],
  useWhen: [
    "Showing the fields of one record, such as an order, an account or an issue",
    "Showing the answers a person gave before they send a form, with a button to change each one",
    "Many short fields in a wide space: set layout to grid, which puts each term above its details and fits as many columns as there is room for",
  ],
  doNotUseWhen: [
    "Comparing the same fields across several records: use Table",
    "Fields the person edits in place: use a form",
    "Listing keyboard shortcuts: use ShortcutList",
  ],
});

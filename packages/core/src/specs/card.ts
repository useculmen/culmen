import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Card",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary: "A bordered surface that groups one subject's title, description, content and actions.",
  behavior: [
    "Card draws a whole card from its title, description, children and footer. Compose the parts for any other layout.",
    "The title is a level 3 heading. Set headingLevel to fit it under the heading before it.",
  ],
  parts: {
    root: { element: "div" },
    header: { element: "div" },
    title: { element: "h3" },
    description: { element: "p" },
    content: { element: "div" },
    footer: { element: "div" },
  },
  props: {},
  data: {
    title: { type: "content", holds: "The title" },
    description: { type: "content", holds: "A line under the title" },
    children: { type: "components", holds: "The content" },
    footer: { type: "components", holds: "The actions at the end" },
  },
  other: {
    headingLevel: "The heading level of the title; default 3",
    level: "The heading level of the title; default 3",
  },
  markup: {
    html: '<div class="culmen-card"><div class="culmen-card__header"><h3 class="culmen-card__title">Team plan</h3><p class="culmen-card__description">For groups of up to ten people.</p></div><div class="culmen-card__content">$24 a month for each seat.</div><div class="culmen-card__footer">Billed every year.</div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-card-bg", "--culmen-card-border", "--culmen-card-padding"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3", "1.4.11"] },
  searchWords: ["panel", "tile", "box"],
  useWhen: [
    "Grouping one subject's summary and actions, such as a plan, a project or a setting",
    "Laying out a dashboard or a grid of comparable items",
  ],
  doNotUseWhen: [
    "Rows of the same fields: use Table",
    "Content that floats over the page: use Popover or Dialog",
    "A whole page section: use a heading and spacing",
  ],
  notInside: ["Card"],
});

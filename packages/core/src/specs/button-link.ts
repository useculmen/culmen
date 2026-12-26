import { iconChoice } from "../icon-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ButtonLink",
  category: "actions",
  status: "beta",
  since: "0.6",
  summary: "A link with the look of a button, for a main step that opens another page.",
  behavior: [
    "It is a link in every way: it opens in a new tab, its address can be copied, and Enter follows it while Space scrolls the page.",
    "A router that wraps a link component, such as `createLink` of TanStack Router, can wrap this one.",
  ],
  parts: { root: { element: "a" }, label: { element: "span" }, icon: { element: "svg" } },
  props: {
    variant: { type: ["solid", "outline", "ghost"], default: "solid" },
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  data: {
    children: { type: "content", required: true, holds: "The label, naming where it leads" },
    href: {
      type: "url",
      required: true,
      holds: "The page, mail address or phone number that it opens",
    },
    startIcon: { ...iconChoice, holds: "An icon before the label" },
    endIcon: { ...iconChoice, holds: "An icon after the label, for a next step or another site" },
  },
  markup: {
    html: '<a class="culmen-button culmen-button-link"><span class="culmen-button__label"></span></a>',
    slots: { children: ".culmen-button__label" },
    attributes: { variant: "data-variant", size: "data-size" },
  },
  dataAttributes: ["data-variant", "data-size"],
  cssVars: [
    "--culmen-button-bg",
    "--culmen-button-bg-hover",
    "--culmen-button-fg",
    "--culmen-button-border",
    "--culmen-button-height",
  ],
  keyboard: { Enter: "follow the link" },
  a11y: { role: "link", wcag: ["1.4.3", "2.1.1", "2.4.4", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["call to action", "cta", "link button"],
  useWhen: [
    "The main step of a page leads to another page, such as New project or Continue to payment",
    "A link stands beside buttons in a header or a card",
  ],
  doNotUseWhen: [
    "Triggering an action on the current page, such as Save: use Button",
    "A link inside a sentence or a list of links: use Link",
  ],
});

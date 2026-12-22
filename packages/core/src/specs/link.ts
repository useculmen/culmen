import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Link",
  category: "actions",
  status: "beta",
  summary: "Navigates to another page or place. Use Button for an action on the current page.",
  parts: { root: { element: "a" } },
  props: {
    tone: { type: ["accent", "neutral"], default: "accent" },
    underline: { type: ["always", "hover"], default: "always" },
  },
  data: {
    children: { type: "content", required: true, holds: "What the link says" },
    href: {
      type: "url",
      required: true,
      holds: "The page, mail address or phone number that it opens",
    },
  },
  markup: {
    html: '<a class="culmen-link"></a>',
    slots: { children: ".culmen-link" },
    attributes: { tone: "data-tone", underline: "data-underline" },
  },
  dataAttributes: ["data-tone", "data-underline"],
  cssVars: ["--culmen-link-color"],
  keyboard: { Enter: "follow the link" },
  a11y: { role: "link", wcag: ["1.4.1", "2.4.4", "2.4.7"] },
  useWhen: ["Taking the person to another page, a file or a place on this page"],
  doNotUseWhen: [
    "Triggering an action such as Save: use Button",
    "A link inside a sentence with underline set to hover: color alone would mark it",
  ],
});

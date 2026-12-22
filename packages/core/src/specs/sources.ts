import { defineSpec } from "../index.ts";

const item = (id: string, href: string, title: string, host: string, quote = "") =>
  `<li class="culmen-sources__item" id="${id}"><a class="culmen-sources__link" href="${href}" rel="noreferrer"><span class="culmen-sources__title">${title}</span><span class="culmen-sources__host">${host}</span></a>${quote && `<q class="culmen-sources__quote">${quote}</q>`}</li>`;

export default defineSpec({
  name: "Sources",
  category: "ai",
  status: "beta",
  summary:
    "Lists the sources an answer drew on under a short summary, each with the passage that supports the answer when there is one, so the person can check a claim without leaving the page. The list is open until the person collapses it.",
  parts: {
    root: { element: "details" },
    summary: { element: "summary" },
    list: { element: "ol" },
    item: { element: "li" },
    link: { element: "a" },
    title: { element: "span" },
    host: { element: "span" },
    quote: { element: "q" },
  },
  props: {
    open: { type: "boolean", default: true },
  },
  state: {
    open: { type: "boolean", holds: "Whether the source list is expanded" },
  },
  markup: {
    html: `<details class="culmen-sources"><summary class="culmen-sources__summary"></summary><ol class="culmen-sources__list">${item("source-1", "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details", "The Details disclosure element", "developer.mozilla.org")}${item("source-2", "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/", "Disclosure pattern", "w3.org", "Enter activates the disclosure control and toggles the content.")}</ol></details>`,
    slots: { summary: ".culmen-sources__summary" },
    attributes: { open: "open" },
  },
  dataAttributes: [],
  cssVars: ["--culmen-sources-fg", "--culmen-sources-host"],
  keyboard: { Enter: "toggle the list, or open the focused source", Space: "toggle the list" },
  a11y: { role: "group", wcag: ["1.3.1", "2.1.1", "2.4.4", "4.1.2"] },
  useWhen: [
    "Showing the documents or pages an answer was based on, under that answer. Start it closed with defaultOpen when an answer has more than about five",
  ],
  doNotUseWhen: [
    "Pointing at the source of one sentence inside the answer: use InlineCitation",
    "Listing files the agent changed: use FileChanges",
  ],
});

import { defineSpec } from "../index.ts";

const item = (id: string, href: string, title: string, host: string) =>
  `<li class="culmen-sources__item" id="${id}"><a class="culmen-sources__link" href="${href}" rel="noreferrer"><span class="culmen-sources__title">${title}</span><span class="culmen-sources__host">${host}</span></a></li>`;

export default defineSpec({
  name: "Sources",
  category: "ai",
  status: "beta",
  summary:
    "Lists the sources an answer drew on, collapsed behind a short summary, so the person can check where a claim came from.",
  parts: {
    root: { element: "details" },
    summary: { element: "summary" },
    list: { element: "ol" },
    item: { element: "li" },
    link: { element: "a" },
    title: { element: "span" },
    host: { element: "span" },
  },
  props: {
    open: { type: "boolean", default: false },
  },
  state: {
    open: { type: "boolean", holds: "Whether the source list is expanded" },
  },
  markup: {
    html: `<details class="culmen-sources"><summary class="culmen-sources__summary"></summary><ol class="culmen-sources__list">${item("source-1", "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details", "The Details disclosure element", "developer.mozilla.org")}${item("source-2", "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/", "Disclosure pattern", "w3.org")}</ol></details>`,
    slots: { summary: ".culmen-sources__summary" },
    attributes: { open: "open" },
  },
  dataAttributes: [],
  cssVars: ["--culmen-sources-fg", "--culmen-sources-host"],
  keyboard: { Enter: "toggle the list, or open the focused source", Space: "toggle the list" },
  a11y: { role: "group", wcag: ["1.3.1", "2.1.1", "2.4.4", "4.1.2"] },
  useWhen: ["Showing the documents or pages an answer was based on, under that answer"],
  doNotUseWhen: [
    "Pointing at the source of one sentence inside the answer: use InlineCitation",
    "Listing files the agent changed: use FileChanges",
  ],
});

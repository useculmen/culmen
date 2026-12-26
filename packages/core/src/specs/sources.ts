import { defineSpec } from "../spec.ts";

const item = (id: string, href: string, title: string, host: string, quote = "", match = "") =>
  `<li class="culmen-sources__item" id="${id}"><a class="culmen-sources__link" href="${href}" rel="noreferrer"><span class="culmen-sources__title">${title}</span><span class="culmen-sources__host">${host}</span>${match && `<span class="culmen-sources__score">${match}</span>`}</a>${quote && `<q class="culmen-sources__quote">${quote}</q>`}</li>`;

export default defineSpec({
  name: "Sources",
  category: "conversation",
  status: "beta",
  since: "0.2",
  summary:
    "Lists the sources a response drew on under a short summary, each with the passage that supports the response when there is one.",
  behavior: [
    "The list is open until the person collapses it.",
    "`score` on a source, from 0 to 1, shows in words after its site, such as 82% match. The list keeps the order the app gives. A score outside 0 to 1 shows nothing.",
    "Each source is a plain link, so the browser loads its page. When a source is a page of the app itself, handle the click on Sources and let the router open it.",
  ],
  parts: {
    root: { element: "details" },
    summary: { element: "summary" },
    list: { element: "ol" },
    item: { element: "li" },
    link: { element: "a" },
    title: { element: "span" },
    host: { element: "span" },
    score: { element: "span" },
    quote: { element: "q" },
  },
  props: {
    open: { type: "boolean", default: true },
  },
  state: {
    open: { type: "boolean", holds: "Whether the source list is expanded" },
  },
  other: {
    sources: "The sources, listed in order; InlineCitation points at one by its id",
    summary: "Text of the line that opens the list, Used {count} sources by default",
    onToggle:
      "Runs each time the native details element opens or closes, with its toggle event, before onOpenChange",
  },
  markup: {
    html: `<details class="culmen-sources"><summary class="culmen-sources__summary"></summary><ol class="culmen-sources__list">${item("source-1", "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details", "The Details disclosure element", "developer.mozilla.org")}${item("source-2", "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/", "Disclosure pattern", "w3.org", "Enter activates the disclosure control and toggles the content.", "82% match")}</ol></details>`,
    slots: { summary: ".culmen-sources__summary" },
    attributes: { open: "open" },
  },
  dataAttributes: [],
  cssVars: ["--culmen-sources-fg", "--culmen-sources-host"],
  keyboard: { Enter: "toggle the list, or open the focused source", Space: "toggle the list" },
  a11y: { role: "group", wcag: ["1.3.1", "2.1.1", "2.4.4", "4.1.2"] },
  searchWords: ["citations", "references", "footnotes", "search results", "relevance score"],
  useWhen: [
    "Showing the documents or pages a response was based on, under that response. Start it closed with defaultOpen when a response has more than about five",
  ],
  doNotUseWhen: [
    "Pointing at the source of one sentence inside the response: use InlineCitation",
    "Listing files the agent changed: use FileChanges",
  ],
});

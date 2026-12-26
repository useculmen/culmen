import { defineSpec } from "../spec.ts";

const item = (level: number, id: string, label: string) =>
  `<li class="culmen-table-of-contents__item"><a class="culmen-table-of-contents__link" href="#${id}" data-level="${level}">${label}</a></li>`;

export default defineSpec({
  name: "TableOfContents",
  category: "navigation",
  status: "beta",
  since: "0.7",
  summary:
    "Links to the sections of a long page or panel, with a mark on the section the person is reading.",
  behavior: [
    "Every item is a plain link to the `id` of a heading, so it works before any script has run and can be opened in a new tab or copied.",
    "The mark follows the scrolling of the page, or of the panel that holds the headings. A heading counts once it is near the top. When a fixed header covers the top, give the headings a `scroll-margin-top`, and the browser and the mark both keep to it.",
    "At the end of the page the last section is marked, even when it is too short to reach the top. A pressed link is marked at once, and stays marked until the person scrolls.",
    "Nothing is marked above the first heading.",
    "`headingItems` from @culmen/core reads the items from headings on the page that have an id: levels 2 and 3, or the levels it is given. Markdown gives its headings ids with `headingIds`. To show the list in the HTML from a server, pass `items` that the app already knows.",
    "Give `current` to hold the mark in the app, and change it in `onCurrentChange`. The reason in its details is `scroll` or `item-press`.",
  ],
  parts: {
    root: { element: "nav" },
    list: { element: "ol" },
    item: { element: "li" },
    link: { element: "a" },
  },
  props: {},
  needsApp: true,
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "The id of the heading" },
        label: { type: "string", required: true, holds: "The words of the heading" },
        level: {
          type: "option",
          options: [1, 2, 3],
          holds: "How deep the section is, 1 when not given",
        },
      },
      holds: "The sections in the order of the page",
    },
  },
  state: {
    current: {
      type: "string | null",
      holds: "The id of the section the person is reading, or null above the first one",
      view: true,
    },
  },
  markup: {
    html: `<nav class="culmen-table-of-contents" aria-label="On this page"><ol class="culmen-table-of-contents__list">${item(1, "install", "Install")}${item(2, "with-a-theme", "With a theme")}${item(1, "first-page", "Your first page")}</ol></nav>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-level"],
  cssVars: [
    "--culmen-table-of-contents-fg",
    "--culmen-table-of-contents-line",
    "--culmen-table-of-contents-current",
    "--culmen-table-of-contents-indent",
  ],
  keyboard: { Tab: "next link", Enter: "go to the section" },
  a11y: {
    role: "navigation",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.4.1", "2.4.4", "2.4.7", "2.4.8", "2.5.8"],
  },
  searchWords: ["on this page", "contents", "toc", "scroll spy", "page outline", "anchor links"],
  useWhen: [
    "A long page, such as a guide, a report or a policy, that people come to for one section",
    "Beside a long response or document in a panel, so that people see where they are",
  ],
  doNotUseWhen: [
    "Moving between pages: use Sidebar or NavigationMenu",
    "Showing one section at a time: use Tabs",
    "Steps that a person completes in order: use Stepper",
    "A page with two or three short sections: the headings are enough",
  ],
});

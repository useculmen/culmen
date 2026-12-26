import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Pagination",
  category: "navigation",
  status: "beta",
  since: "0.2",
  summary:
    "Moves through a set split into pages, with previous and next steps, the current page marked and gaps shown as an ellipsis.",
  behavior: [
    "Without getHref, the pages and steps are buttons and onPageChange tells the app the page. With getHref, which returns the address of a page, they are links, so a page opens in a new tab and works before JavaScript loads.",
  ],
  parts: {
    root: { element: "nav" },
    list: { element: "ul" },
    item: { element: "li" },
    link: { element: "a" },
    step: { element: "a" },
    ellipsis: { element: "span" },
  },
  props: {},
  data: {
    pageCount: { type: "number", holds: "How many pages there are. Pass this, or total" },
    total: { type: "number", holds: "How many items there are, from which it counts the pages" },
    pageSize: { type: "number", holds: "How many items fit on a page, 10 at first" },
    siblings: {
      type: "number",
      holds: "How many pages show on each side of the current one, 1 at first",
    },
    boundaries: { type: "number", holds: "How many pages always show at each end, 1 at first" },
  },
  needsApp: true,
  state: {
    page: { type: "number", holds: "The current page, counting from 1" },
  },
  markup: {
    html: '<nav class="culmen-pagination" aria-label="Pagination"><ul class="culmen-pagination__list"><li class="culmen-pagination__item"><a class="culmen-pagination__step" role="link" tabindex="-1" aria-disabled="true" data-step="previous" data-disabled>Previous</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=1" aria-label="Page 1" aria-current="page" data-current>1</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=2" aria-label="Page 2">2</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=3" aria-label="Page 3">3</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=4" aria-label="Page 4">4</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=5" aria-label="Page 5">5</a></li><li class="culmen-pagination__item"><span class="culmen-pagination__ellipsis" aria-hidden="true">…</span></li><li class="culmen-pagination__item"><a class="culmen-pagination__link" href="?page=9" aria-label="Page 9">9</a></li><li class="culmen-pagination__item"><a class="culmen-pagination__step" href="?page=2" data-step="next">Next</a></li></ul></nav>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-step", "data-current", "data-disabled"],
  cssVars: ["--culmen-pagination-size", "--culmen-pagination-current-border"],
  keyboard: {
    Enter: "go to the focused page or step",
  },
  a11y: {
    role: "navigation",
    wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.4", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["pager", "page numbers"],
  useWhen: [
    "Moving through results or rows split into numbered pages, where the page can be linked or bookmarked",
  ],
  doNotUseWhen: [
    "A feed read top to bottom: load more as the reader scrolls",
    "The path to the current page: use Breadcrumb",
    "Steps of a task in order: use Stepper",
  ],
});

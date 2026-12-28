import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "VirtualList",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "A scrolling list for thousands of rows of any height. It keeps only the rows near the view in the page, and more rows can load at either end without moving what the person reads.",
  behavior: [
    "When items change, the row at the top of the view stays where it is, so older rows can load above it. If that row is gone, the scroll position stays.",
    "startAt and estimateSize are read once, when the list opens.",
    "With startAt set to end, the list opens at its last row and stays there as rows arrive, until the person scrolls away.",
    "onStartReached and onEndReached run when the rows in the page come close to that end, once for each number of items, so a slow answer is not asked for twice.",
    "A row that holds the focus stays in the page when it scrolls out of view.",
    "Rows out of view are not in the page, so the browser's find in page does not see them. Offer a search when people need one.",
  ],
  parts: {
    root: { element: "div" },
    content: { element: "div" },
    item: { element: "div" },
  },
  props: {
    startAt: { type: ["start", "end"], default: "start" },
  },
  other: {
    items: "All the items, of which only the rows near the view are drawn",
    itemKey: "Returns an id that stays with an item when the list changes",
    estimateSize: "The height in pixels a row is taken to have until it is measured; default 40",
    overscan: "How many rows are drawn past each edge of the view; default 4",
    onStartReached:
      "Runs when the first row is drawn, also at first, once for each number of items; load earlier items here",
    onEndReached:
      "Runs when the last row is drawn, also at first, once for each number of items; load later items here",
  },
  markup: {
    html: '<div class="culmen-virtual-list" role="list" tabindex="0"><div class="culmen-virtual-list__content" role="presentation"></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-virtual-list-size", "--culmen-virtual-list-skip"],
  keyboard: {
    Tab: "focus the list, then move between the controls in its rows",
    ArrowDown: "scroll down when the list has focus",
    ArrowUp: "scroll up when the list has focus",
    PageDown: "scroll down by a page",
    PageUp: "scroll up by a page",
    Home: "scroll to the first row",
    End: "scroll to the last row",
  },
  a11y: { role: "list", wcag: ["1.3.1", "2.1.1", "2.4.3", "2.4.7", "4.1.2"] },
  searchWords: ["infinite scroll", "windowing", "long list", "virtualized"],
  useWhen: [
    "A list of hundreds or thousands of rows that is slow when every row is in the page, such as an activity feed or search results",
    "Rows that load as the person scrolls: load older ones in onStartReached or later ones in onEndReached",
    "Inside a container with a set height, because the list fills it and scrolls",
  ],
  doNotUseWhen: [
    "A list of up to about a hundred rows: render them all, so find in page and printing work",
    "A chat: use MessageFeed",
    "The log of an app or a server: use LogViewer",
    "Records with columns to compare, sort or select: use DataTable",
    "Picking one option from many: use Combobox",
  ],
});

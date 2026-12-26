import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "LinkList",
  category: "navigation",
  status: "beta",
  since: "0.3",
  summary:
    "A list of rows that are links, one of which can be marked as the one now open, such as the issues, conversations or runs beside a detail pane.",
  parts: {
    root: { element: "ul" },
    item: { element: "li" },
    link: { element: "a" },
  },
  props: {
    virtual: { type: "boolean", default: false },
  },
  other: {
    href: "The address the link goes to",
    current: "Marks the link to what the person is looking at",
  },
  markup: {
    html: '<ul class="culmen-link-list"><li class="culmen-link-list__item"><a class="culmen-link-list__link" href="#issue=CUL-142" aria-current="true">Sort order is lost on reload</a></li><li class="culmen-link-list__item"><a class="culmen-link-list__link" href="#issue=CUL-143">Add a phone layout</a></li><li class="culmen-link-list__item"><a class="culmen-link-list__link" href="#issue=CUL-144">Export the table as a file</a></li></ul>',
    slots: {},
    attributes: { virtual: "data-virtual" },
  },
  dataAttributes: ["data-virtual"],
  cssVars: [
    "--culmen-link-list-gap",
    "--culmen-link-list-padding",
    "--culmen-link-list-current-bg",
    "--culmen-link-list-current-fg",
    "--culmen-link-list-row-size",
  ],
  keyboard: { Tab: "next link", Enter: "follows the focused link" },
  a11y: { role: "list", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.4.4", "2.4.7", "2.4.8"] },
  searchWords: ["list of links", "master list"],
  useWhen: [
    "Rows that each open a record in a pane beside or after the list, with a link the app builds so the open record can be shared",
    "A list of recent chats, runs or files where one row is the one now shown",
    "Set virtual for a list of hundreds of rows: the browser skips layout and paint of rows out of view, which stay in the page for search and screen readers",
  ],
  doNotUseWhen: [
    "The main sections of an app: use Sidebar or NavigationMenu",
    "Rows the user compares field by field or sorts: use Table or DataTable",
    "Rows that act without going anywhere: use Item with a Button",
  ],
});

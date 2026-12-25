import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "PageHeader",
  category: "layout",
  status: "beta",
  since: "0.7",
  summary:
    "The top of a page: its title as the h1, with an optional breadcrumb, status, description and actions, and a row for a search field or a view switch.",
  behavior: [
    "Focus moves to the title when the header mounts, or when `title` changes after the address did, so a screen reader reads where the person arrived. It does not move on the page the browser opened, when a title loads late, on hydration, while the person types, or with `focus` false.",
    "`documentTitle` is written to the tab only when given, so a router that sets the title keeps it.",
    "Give `actions` an ActionGroup when there is more than one. Where the header is narrow, only its main action and a More menu stay beside the title. Any other content of `actions` moves to a row of its own under the title.",
    "`children` stay in reach at every width. They sit beside the title in a wide header, and in a row of their own under it below 60rem. Tab reaches them before the actions, except that a browser with `reading-flow` follows the rows.",
    "The header looks at its own width and not at the screen, so it also folds beside a sidebar.",
    "`focusHeading` from `@culmen/core` moves focus to the h1 by hand, such as in an app that keeps one header and changes pages without changing the address.",
  ],
  parts: {
    root: { element: "header" },
    breadcrumb: { element: "div" },
    start: { element: "div" },
    heading: { element: "div" },
    title: { element: "h1" },
    status: { element: "div" },
    description: { element: "div" },
    content: { element: "div" },
    actions: { element: "div" },
  },
  props: {
    focus: { type: "boolean", default: true },
  },
  other: {
    title: "The title of the page, shown as its h1",
    description: "A short line under the title",
    status: "What state the thing on the page is in, beside the title, such as a Badge",
    breadcrumb: "The way back to the pages above this one, over the title, such as a Breadcrumb",
    start:
      "A control before the title, such as the trigger of a Sidebar or a button that goes back",
    children:
      "What people use all the time and must never fold away, such as a search field and a SegmentedControl that switches the view",
    actions: "What a person can do with the page: an ActionGroup, or one or two Buttons",
    documentTitle:
      "The title of the browser tab while the header is shown. Leave it out when the router sets it",
  },
  markup: {
    html: '<header class="culmen-page-header"><div class="culmen-page-header__breadcrumb"></div><div class="culmen-page-header__start"></div><div class="culmen-page-header__heading"><h1 class="culmen-page-header__title" tabindex="-1"></h1><div class="culmen-page-header__status"></div></div><div class="culmen-page-header__description"></div><div class="culmen-page-header__content"></div><div class="culmen-page-header__actions"></div></header>',
    slots: {
      breadcrumb: ".culmen-page-header__breadcrumb",
      start: ".culmen-page-header__start",
      title: ".culmen-page-header__title",
      status: ".culmen-page-header__status",
      description: ".culmen-page-header__description",
      children: ".culmen-page-header__content",
      actions: ".culmen-page-header__actions",
    },
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-page-header-gap"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3", "1.4.10", "2.4.2", "2.4.3", "2.4.6", "2.4.7"] },
  searchWords: ["page title", "title bar", "page heading", "page toolbar"],
  useWhen: [
    "The start of each page of an app, with the title of the page and what can be done with it",
    "An app that changes pages without loading them and has to move focus to the new title",
    "A title with a search field, a view switch and actions that must not push the content down on a phone",
  ],
  doNotUseWhen: [
    "A heading of a section inside a page: use Heading",
    "The bar with the navigation of the whole app: use AppShell",
    "The top of a card or a dialog: use its title",
  ],
});

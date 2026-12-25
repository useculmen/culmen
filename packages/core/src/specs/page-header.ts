import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "PageHeader",
  category: "layout",
  status: "beta",
  summary:
    "The top of a page: its title as the h1, with an optional breadcrumb, status, description and actions.",
  behavior: [
    "Focus moves to the title when the header mounts, or when `title` changes after the address did, so a screen reader reads where the person arrived. It does not move on the page the browser opened, when a title loads late, on hydration, while the person types, or with `focus` false.",
    "`documentTitle` is written to the tab only when given, so a router that sets the title keeps it.",
    "In a narrow container the actions move to a row of their own under the title. Give at most three buttons, and put the rest in a Menu.",
    "`focusHeading` from `@culmen/core` moves focus to the h1 by hand, such as in an app that keeps one header and changes pages without changing the address.",
  ],
  parts: {
    root: { element: "header" },
    breadcrumb: { element: "div" },
    heading: { element: "div" },
    title: { element: "h1" },
    status: { element: "div" },
    description: { element: "div" },
    actions: { element: "div" },
  },
  props: {
    focus: { type: "boolean", default: true },
  },
  markup: {
    html: '<header class="culmen-page-header"><div class="culmen-page-header__breadcrumb"></div><div class="culmen-page-header__heading"><h1 class="culmen-page-header__title" tabindex="-1"></h1><div class="culmen-page-header__status"></div></div><div class="culmen-page-header__description"></div><div class="culmen-page-header__actions"></div></header>',
    slots: {
      breadcrumb: ".culmen-page-header__breadcrumb",
      title: ".culmen-page-header__title",
      status: ".culmen-page-header__status",
      description: ".culmen-page-header__description",
      actions: ".culmen-page-header__actions",
    },
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-page-header-gap"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3", "1.4.10", "2.4.2", "2.4.3", "2.4.6", "2.4.7"] },
  useWhen: [
    "The start of each page of an app, with the title of the page and what can be done with it",
    "An app that changes pages without loading them and has to move focus to the new title",
  ],
  doNotUseWhen: [
    "A heading of a section inside a page: use Heading",
    "The bar with the navigation of the whole app: use AppShell",
    "The top of a card or a dialog: use its title",
  ],
});

import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Breadcrumb",
  category: "navigation",
  status: "beta",
  since: "0.2",
  summary:
    "The path from the top of a site to the current page, as an ordered list of links inside a labelled navigation landmark.",
  behavior: [
    "The `switcher` of an item follows its name, for a compact ScopeSwitcher that changes that level while the name stays a link to it.",
  ],
  parts: {
    root: { element: "nav" },
    list: { element: "ol" },
    item: { element: "li" },
    link: { element: "a" },
    page: { element: "span" },
  },
  props: {
    separator: { type: ["chevron", "slash"], default: "chevron" },
  },
  other: {
    current: "Marks the page the person is on, shown as text instead of a link",
    switcher: "A control shown after the item, such as a ScopeSwitcher that changes to a sibling",
  },
  markup: {
    html: '<nav class="culmen-breadcrumb" aria-label="Breadcrumb"><ol class="culmen-breadcrumb__list"><li class="culmen-breadcrumb__item"><a class="culmen-breadcrumb__link" href="/">Home</a></li><li class="culmen-breadcrumb__item"><a class="culmen-breadcrumb__link" href="/settings">Settings</a></li><li class="culmen-breadcrumb__item"><span class="culmen-breadcrumb__page" aria-current="page">Profile</span></li></ol></nav>',
    slots: {},
    attributes: { separator: "data-separator" },
  },
  dataAttributes: ["data-separator"],
  cssVars: ["--culmen-breadcrumb-gap", "--culmen-breadcrumb-separator"],
  keyboard: {},
  a11y: { role: "navigation", wcag: ["1.3.1", "1.4.3", "1.4.11", "2.4.4", "2.4.7", "2.4.8"] },
  searchWords: ["breadcrumbs", "path"],
  useWhen: [
    "Showing where a page sits in a hierarchy several levels deep, with a way back up each level",
  ],
  doNotUseWhen: [
    "A flat site one level deep: the page heading is enough",
    "Steps of a task in order: use Stepper",
    "Switching between peer views: use Tabs",
  ],
});

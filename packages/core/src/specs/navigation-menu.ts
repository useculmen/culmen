import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "NavigationMenu",
  category: "navigation",
  status: "beta",
  since: "0.2",
  summary:
    "A site's top-level links, where some items open a panel of links on press or hover, shown in one shared viewport.",
  parts: {
    root: { element: "nav" },
    list: { element: "ul" },
    item: { element: "li" },
    trigger: { element: "button" },
    content: { element: "div" },
    link: { element: "a" },
    description: { element: "span" },
    viewport: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  state: {
    value: { type: "string | null", holds: "The value of the open menu item" },
  },
  markup: {
    html: '<nav class="culmen-navigation-menu" aria-label="Site"><ul class="culmen-navigation-menu__list"><li class="culmen-navigation-menu__item"><button class="culmen-navigation-menu__trigger" type="button" aria-expanded="false">Products</button></li><li class="culmen-navigation-menu__item"><a class="culmen-navigation-menu__link" href="/docs" aria-current="page" data-current>Docs</a></li><li class="culmen-navigation-menu__item"><a class="culmen-navigation-menu__link" href="/pricing">Pricing</a></li></ul><div class="culmen-navigation-menu__viewport" tabindex="-1" hidden></div></nav>',
    slots: {},
    attributes: { orientation: "data-orientation" },
  },
  dataAttributes: ["data-orientation", "data-open", "data-current"],
  cssVars: ["--culmen-navigation-menu-height", "--culmen-navigation-menu-panel-width"],
  keyboard: {
    Enter: "open or close the focused item's panel, or follow the focused link",
    Space: "open or close the focused item's panel",
    ArrowDown: "move into the open panel in a horizontal menu",
    Tab: "move through the items and into an open panel",
    Escape: "close the open panel and return focus to its trigger",
  },
  a11y: {
    role: "navigation",
    wcag: ["1.3.1", "1.4.11", "1.4.13", "2.1.1", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["navbar", "nav bar", "mega menu", "top navigation"],
  useWhen: [
    "A website's header navigation, where some sections group several pages under one item",
  ],
  doNotUseWhen: [
    "An app's main navigation beside the page: use Sidebar",
    "Commands and actions rather than pages: use Menu or Menubar",
  ],
});

import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Sidebar",
  category: "navigation",
  status: "beta",
  summary:
    "The app's main navigation in a panel beside the page, which collapses off canvas or to icons, toggles with a shortcut and becomes a drawer when its provider is narrower than its breakpoint.",
  parts: {
    provider: { element: "div" },
    root: { element: "nav" },
    panel: { element: "div" },
    header: { element: "div" },
    content: { element: "div" },
    footer: { element: "div" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    menu: { element: "ul" },
    item: { element: "li" },
    entry: { element: "a" },
    icon: { element: "span" },
    label: { element: "span" },
    badge: { element: "span" },
    trigger: { element: "button" },
    rail: { element: "button" },
    inset: { element: "main" },
  },
  props: {
    side: { type: ["start", "end"], default: "start" },
    variant: { type: ["sidebar", "floating", "inset"], default: "sidebar" },
    collapsible: { type: ["offcanvas", "icon", "none"], default: "offcanvas" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the sidebar is expanded" },
  },
  markup: {
    html: '<div class="culmen-sidebar-provider" data-state="expanded"><nav class="culmen-sidebar" id="sidebar" aria-label="Main" data-state="expanded"><div class="culmen-sidebar__panel"><div class="culmen-sidebar__header"></div><div class="culmen-sidebar__content"><div class="culmen-sidebar__group" role="group" aria-labelledby="sidebar-group"><div class="culmen-sidebar__group-label" id="sidebar-group">Workspace</div><ul class="culmen-sidebar__menu"><li class="culmen-sidebar__item"><a class="culmen-sidebar__entry" href="/inbox" aria-current="page" data-current><span class="culmen-sidebar__icon" aria-hidden="true"></span><span class="culmen-sidebar__label">Inbox</span><span class="culmen-sidebar__badge">3</span></a></li><li class="culmen-sidebar__item"><a class="culmen-sidebar__entry" href="/projects"><span class="culmen-sidebar__icon" aria-hidden="true"></span><span class="culmen-sidebar__label">Projects</span></a><ul class="culmen-sidebar__menu" data-sub><li class="culmen-sidebar__item"><a class="culmen-sidebar__entry" href="/projects/culmen"><span class="culmen-sidebar__label">Culmen</span></a></li></ul></li></ul></div></div><div class="culmen-sidebar__footer"></div></div></nav><main class="culmen-sidebar-inset"><button class="culmen-sidebar__trigger" type="button" aria-controls="sidebar" aria-expanded="true"><span class="culmen-sidebar__label">Sidebar</span></button></main></div>',
    slots: {},
    attributes: {
      side: { on: ".culmen-sidebar", name: "data-side" },
      variant: { on: ".culmen-sidebar", name: "data-variant" },
      collapsible: { on: ".culmen-sidebar", name: "data-collapsible" },
    },
  },
  dataAttributes: [
    "data-state",
    "data-side",
    "data-variant",
    "data-collapsible",
    "data-current",
    "data-sub",
  ],
  cssVars: [
    "--culmen-sidebar-width",
    "--culmen-sidebar-width-icon",
    "--culmen-sidebar-height",
    "--culmen-sidebar-breakpoint",
    "--culmen-sidebar-bg",
    "--culmen-sidebar-border",
  ],
  keyboard: {
    "Mod+B":
      "expand or collapse the sidebar, or open and close it on narrow screens; set by shortcut",
    Escape: "close the sidebar drawer on narrow screens",
  },
  a11y: {
    role: "navigation",
    wcag: ["1.3.1", "1.4.10", "1.4.11", "2.1.1", "2.4.1", "2.4.7", "2.5.8", "4.1.2"],
  },
  useWhen: [
    "An app's main navigation with more destinations than fit in a header, shown beside every page",
  ],
  doNotUseWhen: [
    "A marketing site with a few top-level pages: use NavigationMenu",
    "Switching views of one subject: use Tabs",
    "A panel of details for the current item: use Drawer",
  ],
});

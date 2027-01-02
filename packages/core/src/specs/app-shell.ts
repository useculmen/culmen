import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "AppShell",
  category: "layout",
  status: "beta",
  since: "0.2",
  summary:
    "The frame of an app page: a skip link to the main content, a sticky banner header and the main landmark. Holds a Sidebar layout or a single column.",
  behavior: [
    "When the page scrolls, a control that takes focus and a heading that a link jumps to stop below the header. Safari does this for the heading only. This is off on a page with a Sidebar, where it would make the page scroll when the first links of the sidebar take focus.",
    "Set `scroll-padding-block-start` yourself on the element that scrolls when that is not the page, or when the header is taller than its default.",
  ],
  parts: {
    root: { element: "div" },
    skip: { element: "a" },
    header: { element: "header" },
    main: { element: "main" },
  },
  props: {},
  other: {
    mainId: 'The id of AppShell.Main, which the skip link moves focus to; default "main"',
    skipLabel: 'The text of the link that skips to the main content; default "Skip to content"',
  },
  markup: {
    html: '<div class="culmen-app-shell"><a class="culmen-app-shell__skip" href="#main">Skip to content</a><header class="culmen-app-shell__header">Culmen</header><main class="culmen-app-shell__main" id="main" tabindex="-1">Dashboard</main></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-app-shell-header-height", "--culmen-app-shell-header-bg"],
  keyboard: {
    Tab: "the first Tab from the top of the page shows the skip link",
    Enter: "on the skip link, move focus to the main content without changing the URL",
  },
  a11y: { role: "banner", wcag: ["1.3.1", "2.4.1", "2.4.3", "2.4.7", "2.4.11"] },
  searchWords: ["app bar", "page layout", "page frame"],
  useWhen: [
    "Every page of an app, around its Sidebar layout or single column. With a Sidebar, give Sidebar.Inset the main id instead of using AppShell.Main",
  ],
  doNotUseWhen: ["A component inside a page: AppShell is the page frame and appears once"],
});

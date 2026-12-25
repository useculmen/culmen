import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ScrollArea",
  category: "layout",
  status: "beta",
  since: "0.2",
  summary: "A region with its own native scrolling and slim scrollbars that match the theme.",
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    scrollbar: { element: "div" },
    thumb: { element: "div" },
  },
  props: {},
  markup: {
    html: '<div class="culmen-scroll-area"><div class="culmen-scroll-area__viewport" role="region" aria-label="Release tags" tabindex="0"><div class="culmen-scroll-area__content">v1.2.0</div></div><div class="culmen-scroll-area__scrollbar" aria-hidden="true" data-orientation="vertical"><div class="culmen-scroll-area__thumb" data-orientation="vertical"></div></div><div class="culmen-scroll-area__scrollbar" aria-hidden="true" data-orientation="horizontal"><div class="culmen-scroll-area__thumb" data-orientation="horizontal"></div></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [
    "data-orientation",
    "data-visible",
    "data-dragging",
    "data-overflow-x",
    "data-overflow-y",
  ],
  cssVars: [
    "--culmen-scroll-area-scrollbar-size",
    "--culmen-scroll-area-thumb",
    "--culmen-scroll-area-thumb-hover",
  ],
  keyboard: {
    Tab: "focus the viewport when nothing inside it takes focus",
    ArrowDown: "scroll down",
    ArrowUp: "scroll up",
    PageDown: "scroll down by a view",
    PageUp: "scroll up by a view",
    Home: "scroll to the top",
    End: "scroll to the bottom",
  },
  a11y: { role: "region", wcag: ["1.4.10", "1.4.11", "2.1.1", "2.4.7"] },
  searchWords: ["custom scrollbar", "scroll container"],
  useWhen: [
    "A panel, list or code block that scrolls inside a fixed height or width",
    "A sidebar or menu whose scrollbars should match the theme",
  ],
  doNotUseWhen: [
    "The whole page: let the document scroll",
    "Content that fits without scrolling: give it room instead",
  ],
});
